import bcrypt from "bcrypt";
import { emitter} from "../../SERVICES/send-email.service.js";
import { User } from "../../DB/models/user-models.js"
import { Encryption } from "../../UTILS/encryption-utils.js";
import jwt from "jsonwebtoken";
 import { BlackListTokens } from "../../DB/models/black-list-models.js";
import { v4 as uuidv4 } from "uuid";
import { randomInt } from "crypto";

import * as emailTpl from "../../UTILS/email-templates.js";
console.log("[email-templates exports] =>", Object.keys(emailTpl));


const httpError = (status, message) => {
  const err = new Error(message);
  err.statusCode = status;
  return err;
};


export const signup = async (req, res, next) => {
  // المدخلات جاية سليمة من الـ schema
  const { username, email, password, age, phone } = req.body;

  // 1) Normalize
  const normEmail = String(email).trim().toLowerCase();
  const normUsernameRaw = String(username || "").trim();
  const normUsername = normUsernameRaw || normEmail.split("@")[0];

  // 2) تأكّد عدم وجود الإيميل
  const existing = await User.findOne({ email: normEmail }).lean();
  if (existing) {
    if (existing.isEmailVerified === false) {
      throw httpError(409, "Account exists but not verified. Please verify your email or request a new link.");
    }
    throw httpError(400, "This email is already taken");
  }

  // 3) Hash password
  const saltRounds = Number(process.env.SALT ?? 10);
  if (!Number.isInteger(saltRounds) || saltRounds < 8 || saltRounds > 15) {
    throw httpError(500, "Invalid SALT rounds config");
  }
  const hashedPassword = await bcrypt.hash(password, saltRounds);

  // 4) Encrypt phone
  const ENC_KEY = (process.env.ENCRYPTION_KEY || "").trim();
  if (!ENC_KEY) throw httpError(500, "ENCRYPTION_KEY is missing");
  const encryptedPhone = await Encryption({ Value: phone, secretKey: ENC_KEY });

  // 5) إنشاء المستخدم (مع معالجة E11000)
  let newUser;
  try {
    newUser = await User.create({
      username: normUsername,
      email: normEmail,
      password: hashedPassword,
      age,
      phone: encryptedPhone,
      isEmailVerified: false,
    });
  } catch (e) {
    if (e?.code === 11000 && e?.keyPattern?.email) {
      throw httpError(400, "This email is already taken");
    }
    throw e;
  }

  // 6) توليد توكن التفعيل
  const EMAIL_TOKEN_SECRET = (process.env.SIGNATURE_OF_TOKEN || "").trim();
  if (!EMAIL_TOKEN_SECRET) throw httpError(500, "SIGNATURE_OF_TOKEN is missing");

  const emailTokenExpires = (process.env.EMAIL_TOKEN_EXPIRES || "15m").trim();
  const verifyToken = jwt.sign({ email: normEmail }, EMAIL_TOKEN_SECRET, { expiresIn: emailTokenExpires });

  // 7) بناء رابط التفعيل
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const host = req.get("host");
  const baseUrl = process.env.BASE_URL || `${proto}://${host}`;
  const verifyUrl = `${baseUrl}/auth/verifyEmail/${encodeURIComponent(verifyToken)}`;

  // 8) تجهيز التمبليت + إرسال عبر الـ Emitter
  const tpl = emailTpl.verifyEmailTemplate({ username: normUsername, verifyUrl });

  let emailQueued = false;
  try {
    emitter.emit("sendEmail", {
      to: normEmail,
      subject: tpl.subject,
      html: tpl.html,
      text: tpl.text,
    });
    emailQueued = true;
  } catch {
    // ما نعطّلش إنشاء المستخدم لو حصلت مشكلة في الإرسال
  }

  // 9) Response
  return res.status(201).json({
    success: true,
    message: "User created successfully and verification email sent",
    emailQueued,
    user: { id: newUser._id, username: newUser.username, email: newUser.email },
  });
};


export const loginService = async (req, res, next) => {
  try {
    const { email, password } = req.body; // validationMiddleware بيضمنهم

    // 1) Normalize
    const normEmail = String(email || "").trim().toLowerCase();

    // 2) Find user (افتح الحقول اللي عليها select:false)
    const user = await User.findOne({ email: normEmail })
      .select("+password +isEmailVerified");

    if (!user) return next(httpError(400, "Invalid email or password"));

    // 3) Password check
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return next(httpError(400, "Invalid email or password"));

    // 4) منع الدخول قبل التفعيل
    if (!user.isEmailVerified) {
      return next(httpError(403, "Please verify your email before logging in"));
    }

    // 5) JWT config
    const ACCESS_SECRET  = (process.env.JWT_SECRET_LOGIN   || "").trim();
    const REFRESH_SECRET = (process.env.JWT_SECRET_REFRESH || "").trim();
    if (!ACCESS_SECRET || !REFRESH_SECRET) {
      return next(httpError(500, "JWT secrets not configured"));
    }
    const accessExp  = (process.env.JWT_EXPIRE_ACCESS  || "15m").trim();
    const refreshExp = (process.env.JWT_EXPIRE_REFRESH || "7d").trim();

    // 6) Tokens
    const payload = { id: user._id.toString(), email: user.email };
    const accessToken = jwt.sign(payload, ACCESS_SECRET, {
      expiresIn: accessExp,
      jwtid: uuidv4(),
    });
    const refreshToken = jwt.sign(payload, REFRESH_SECRET, {
      expiresIn: refreshExp,
      jwtid: uuidv4(),
    });

    // 7) Response
    return res.status(200).json({
      success: true,
      message: "User logged in successfully",
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          isEmailVerified: user.isEmailVerified, // ← تم تصحيح الاسم
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// ✅ GET /auth/verifyEmail/:token
// auth.controller.js
export const verifyEmail = async (req, res, next) => {
  try {
    const EMAIL_TOKEN_SECRET = (process.env.SIGNATURE_OF_TOKEN || "").trim();
    const rawToken = req.params.token || req.query.token; // يدعم الاتنين
    if (!rawToken) throw httpError(400, "Token not provided");

    const decoded = jwt.verify(rawToken, EMAIL_TOKEN_SECRET);

    const email = String(decoded.email || "").trim().toLowerCase();
    if (!email) throw httpError(400, "Email not found in token");

    // ✅ حدّث مباشرة وتأكد بالنتيجة (atomic)
    const user = await User.findOneAndUpdate(
      { email },
      { $set: { isEmailVerified: true, verifiedAt: new Date() } },
      { new: true } // رجّع بعد التحديث
    );

    if (!user) throw httpError(404, "User not found");

    return res.status(200).json({
      success: true,
      message: "✅ Email verified successfully!",
      user: { id: user._id, email: user.email, isEmailVerified: user.isEmailVerified }
    });
  } catch (err) {
    next(err);
  }
};

// ✅ POST /auth/refresh-token
    // لو هتقرأ من الكوكي

// ✅ POST /auth/signout
// Headers: Authorization: Bearer <ACCESS>
// Body:    { "refreshToken": "<REFRESH>" }
export const SignOutService = async (req, res, next) => {
  // 1) التوكنز
  const authHeader = req.headers.authorization || req.headers.Authorization;
  const accessToken =
    (authHeader && authHeader.startsWith("Bearer ")) ? authHeader.slice(7) :
    req.headers.accesstoken || req.headers["access_token"] || req.headers.access_token || null;

  const { refreshToken } = req.body ?? {};

  if (!accessToken || !refreshToken) {
    const err = new Error("Missing tokens");
    err.statusCode = 400;
    throw err;
  }

  // 2) أسرار JWT
  const ACCESS_SECRET  = (process.env.JWT_SECRET_LOGIN   || "").trim();
  const REFRESH_SECRET = (process.env.JWT_SECRET_REFRESH || "").trim();
  if (!ACCESS_SECRET || !REFRESH_SECRET) {
    const err = new Error("JWT secrets not configured");
    err.statusCode = 500;
    throw err;
  }

  // 3) Verify + التقاط jti/exp
  const decodedAccess  = jwt.verify(accessToken,  ACCESS_SECRET);
  const decodedRefresh = jwt.verify(refreshToken, REFRESH_SECRET);

  if (!decodedAccess.jti || !decodedRefresh.jti) {
    const err = new Error("Tokens must include jti");
    err.statusCode = 400;
    throw err;
  }

  // 4) إدراج في البلاك ليست
  // تأكد من الاستيراد الصحيح: default ولا named
  // import BlackListTokens from "../../DB/models/black-list-models.js";
  await BlackListTokens.insertMany([
    {
      tokenId: decodedAccess.jti,
      type: "access",
      expiryDate: new Date(decodedAccess.exp * 1000),
      createdAt: new Date(),
    },
    {
      tokenId: decodedRefresh.jti,
      type: "refresh",
      expiryDate: new Date(decodedRefresh.exp * 1000),
      createdAt: new Date(),
    },
  ]);

  return res.status(200).json({ success: true, message: "✅ User logged out successfully" });
};

export const forgotPassword = async (req, res, next) => {
  const { email } = req.body; // validationMiddleware يتأكد إنه موجود وصحيح
  const normEmail = String(email).trim().toLowerCase();

  // 1) هل المستخدم موجود؟
  const user = await User.findOne({ email: normEmail });
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  // (اختياري) لو عايز تسمح فقط للمفعّلين
  // if (!user.isVerified) {
  //   const err = new Error("Please verify your email first");
  //   err.statusCode = 403;
  //   throw err;
  // }

  // 2) توليد OTP آمن (6 أرقام)
  const otp = String(randomInt(100000, 1000000)); // من 100000 إلى 999999

  // 3) تشفير الـ OTP قبل الحفظ
  const hashedOtp = await bcrypt.hash(otp, 10); // salt rounds مناسبة

  // 4) حفظ الـ OTP وتاريخ الانتهاء (5 دقائق)
  user.resetOTP = hashedOtp;
  user.otpExpires = new Date(Date.now() + 5 * 60 * 1000);
  await user.save();

  // 5) تمبليت الإيميل (من email-templates.js)
  const tpl = emailTpl.resetOtpTemplate({ username: user.username, otp });

  // 6) إرسال الإيميل عبر الـ emitter (fire-and-forget)
  let emailQueued = false;
  try {
    emitter.emit("sendEmail", {
      to: user.email,
      subject: tpl.subject,
      html: tpl.html,
      text: tpl.text,
    });
    emailQueued = true;
  } catch {
    // ما نوقفش الفلو… الـ error handler هيمسك لو عملت await بداله
  }

  // 7) الرد
  // ما ترجعش الـ OTP في الإنتاج. نرجّعه فقط لو DEV لتسهيل الاختبار.
  const isDev = (process.env.NODE_ENV || "").toLowerCase() !== "production";
  return res.status(200).json({
    success: true,
    message: "Reset code sent to your email",
    emailQueued,
    ...(isDev ? { otp } : {}), // 👈 شيلها في الإنتاج
  });
};

 // استخدم هيلبر الأخطاء عندك

export const resetPasswordService = async (req, res, next) => {
  try {
    // validationMiddleware يفترض ضامن صحة الفورمات (email/otp/password/confirm)
    const { email, otp, password } = req.body;
    const normEmail = String(email || "").trim().toLowerCase();

    // 1) وجود المستخدم + فتح الحقول لو عليها select:false
    const user = await User.findOne({ email: normEmail })
      .select("+resetOTP +otpExpires +resetOtpTries +password");
    if (!user) return next(httpError(404, "This email is not registered"));

    // 2) وجود الـ OTP وصلاحيته
    if (!user.resetOTP || !user.otpExpires) {
      return next(httpError(400, "No OTP found, please request a new one"));
    }
    const expMs = new Date(user.otpExpires).getTime();
    if (Number.isNaN(expMs) || Date.now() > expMs) {
      return next(httpError(400, "OTP expired, please request a new one"));
    }

    // 3) حدود المحاولات
    const MAX_TRIES = parseInt(process.env.RESET_OTP_MAX_TRIES ?? "5", 10);
    const tries = Number.isFinite(user.resetOtpTries) ? user.resetOtpTries : 0;
    if (tries >= MAX_TRIES) {
      return next(httpError(429, "Too many attempts. Request a new OTP."));
    }

    // 4) مطابقة الـ OTP (مشفّر)
    const otpStr = String(otp ?? "");
    const isOtpMatched = await bcrypt.compare(otpStr, user.resetOTP);
    if (!isOtpMatched) {
      // زوّد المحاولات وسيف
      user.resetOtpTries = tries + 1;
      await user.save();
      return next(httpError(400, "Invalid OTP"));
    }

    // 5) تحديث كلمة السر
    const SALT_ROUNDS = (() => {
      const n = parseInt(process.env.SALT ?? "10", 10);
      return Number.isInteger(n) && n >= 8 && n <= 15 ? n : 10;
    })();

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    user.password = hashedPassword;
    user.passwordChangedAt = new Date();

    // 6) تنظيف بيانات الـ OTP
    user.resetOTP = undefined;
    user.otpExpires = undefined;
    user.resetOtpTries = 0;

    await user.save();

    // (اختياري) إبطال refresh tokens القديمة لو عندك بلاك ليست
    // await BlackListTokens.insertMany([...])

    return res
      .status(200)
      .json({ success: true, message: "✅ Password reset successfully" });
  } catch (err) {
    next(err);
  }
};
export const refreshTokenService = async (req, res, next) => {
  try {
    // 👇 نجمع من 4 أماكن: body, cookie, Authorization, custom header
    const tokenFromBody   = req?.body && typeof req.body === "object" ? req.body.refreshToken : undefined;
    const tokenFromCookie = req?.cookies?.refresh_token;
    const tokenFromAuth   = (() => {
      const h = req.headers?.authorization || "";
      const m = h.match(/^(Bearer|Refresh)\s+(.+)$/i);
      return m ? m[2] : undefined;
    })();
    const tokenFromHdr    = req.headers?.refreshtoken || req.headers?.["x-refresh-token"]; // ← يدعم الهيدر المخصص

    const refreshToken = (tokenFromBody || tokenFromCookie || tokenFromAuth || tokenFromHdr || "").toString().trim();
    if (!refreshToken) return next(httpError(400, "Missing refresh token"));

    const REFRESH_SECRET = (process.env.JWT_SECRET_REFRESH || "").trim();
    const ACCESS_SECRET  = (process.env.JWT_SECRET_LOGIN   || "").trim();
    if (!REFRESH_SECRET || !ACCESS_SECRET) return next(httpError(500, "JWT secrets not configured"));

    let decoded;
    try { decoded = jwt.verify(refreshToken, REFRESH_SECRET); }
    catch { return next(httpError(401, "Invalid or expired refresh token")); }

    const user = await User.findOne({ _id: decoded.id, email: (decoded.email || "").toLowerCase() })
      .select("_id email passwordChangedAt isEmailVerified");
    if (!user) return next(httpError(404, "User not found"));

    if (user.passwordChangedAt) {
      const changedAt = Math.floor(new Date(user.passwordChangedAt).getTime()/1000);
      if (decoded.iat && decoded.iat < changedAt) {
        return next(httpError(401, "Token invalid due to password change"));
      }
    }

    const accessExp  = (process.env.JWT_EXPIRE_ACCESS  || "15m").trim();
    const refreshExp = (process.env.JWT_EXPIRE_REFRESH || "7d").trim();
    const payload = { id: user._id.toString(), email: user.email };

    const newAccessToken = jwt.sign(payload, ACCESS_SECRET, { expiresIn: accessExp,  jwtid: uuidv4() });
    const newRefreshToken= jwt.sign(payload, REFRESH_SECRET,{ expiresIn: refreshExp, jwtid: uuidv4() });

    const isProd = process.env.NODE_ENV === "production";
    if (tokenFromCookie) {
      res.cookie("refresh_token", newRefreshToken, {
        httpOnly: true, secure: isProd, sameSite: isProd ? "none" : "lax",
        path: "/", maxAge: 7 * 24 * 60 * 60 * 1000,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Token refreshed",
      data: {
        accessToken: newAccessToken,
        refreshToken: tokenFromCookie ? undefined : newRefreshToken, // لو من كوكي مش ضروري نرجّعه
      },
    });
  } catch (err) { next(err); }
};