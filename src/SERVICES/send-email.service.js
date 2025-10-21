// src/SERVICES/send-email.service.js
import nodemailer from "nodemailer";
import { EventEmitter } from "node:events";

export const emitter = new EventEmitter();

const MAIL_MODE =
  process.env.MAIL_MODE ||
  (process.env.NODE_ENV === "production" ? "SMTP" : "DEV_LOG");

let transporter = null;
let transporterPromise = null;
let verifiedOnce = false;

console.log(
  "MAIL_MODE =", process.env.MAIL_MODE,
  "| EMAIL_SERVICE =", process.env.EMAIL_SERVICE
);

/** يبني transporter حسب المود */
async function buildTransporter() {
  if (MAIL_MODE === "DEV_LOG") {
    // لا SMTP في الديف — هنرجع null ونتعامل فوق
    return null;
  }

  if (MAIL_MODE === "ETHEREAL") {
    const test = await nodemailer.createTestAccount();
    return nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: { user: test.user, pass: test.pass },
    });
  }

  // SMTP/Gmail
  const {
    EMAIL_SERVICE, // "gmail" أو فارغ
    EMAIL_USER,
    EMAIL_PASS, // App Password لو Gmail
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
  } = process.env;

  if (EMAIL_SERVICE === "gmail") {
    if (!EMAIL_USER || !EMAIL_PASS) {
      throw new Error(
        "Missing Gmail credentials: set EMAIL_USER and EMAIL_PASS (App Password)."
      );
    }
    return nodemailer.createTransport({
      service: "gmail",
      auth: { user: EMAIL_USER, pass: EMAIL_PASS },
    });
  }

  // SMTP يدوي
  if (!SMTP_HOST || !SMTP_PORT || !EMAIL_USER || !EMAIL_PASS) {
    throw new Error(
      "SMTP config missing: set SMTP_HOST, SMTP_PORT, EMAIL_USER, EMAIL_PASS"
    );
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: String(SMTP_SECURE) === "true",
    auth: { user: EMAIL_USER, pass: EMAIL_PASS },
  });
}

async function getTransporter() {
  // DEV_LOG: لا يوجد إرسال فعلي
  if (MAIL_MODE === "DEV_LOG") return null;

  if (transporter) return transporter;
  if (!transporterPromise) transporterPromise = buildTransporter();
  transporter = await transporterPromise;

  // تحقّق مرّة واحدة فقط
  if (transporter && !verifiedOnce && typeof transporter.verify === "function") {
    try {
      await transporter.verify();
      verifiedOnce = true;
      console.log("📨 SMTP verified.");
    } catch (e) {
      console.warn("⚠️ SMTP verify failed (will still attempt to send):", e.message);
    }
  }

  return transporter;
}

/**
 * يرسل إيميل (أو يطبع في الـ DEV_LOG)
 * @param {Object} param0
 * @param {string|string[]} param0.to
 * @param {string} param0.subject
 * @param {string} [param0.html]
 * @param {string} [param0.text]
 * @param {Array}  [param0.attachments]
 */
export const sendEmailServices = async ({
  to,
  subject,
  html,
  text = "",
  attachments = [],
}) => {
  if (!to) throw new Error("sendEmailServices: 'to' is required");
  if (!subject) throw new Error("sendEmailServices: 'subject' is required");

  const textContent = text || "No content.";
  const from =
    process.env.FROM_EMAIL || `Saraha App <${process.env.EMAIL_USER || ""}>`;

  // وضع التطوير: اطبع فقط
  if (MAIL_MODE === "DEV_LOG") {
    console.log("====== DEV EMAIL (NO SMTP) ======");
    console.log("From:", from);
    console.log("To:", to);
    console.log("Subject:", subject);
    if (html) console.log("HTML:\n", html);
    console.log("TEXT:\n", textContent);
    console.log("=================================");
    return { ok: true, dev: true };
  }

  const trans = await getTransporter();
  if (!trans) {
    throw new Error("No transporter available. Check MAIL_MODE / SMTP config.");
  }

  try {
    const info = await trans.sendMail({
      from,
      to,
      subject,
      html,
      text: textContent,
      attachments,
    });

    // لو Ethereal اطبع preview
    const preview = nodemailer.getTestMessageUrl?.(info);
    if (preview) {
      console.log("🔗 Ethereal preview:", preview);
    }

    console.log("✅ Email sent:", info.messageId || info.response);
    return { ok: true, messageId: info.messageId || null, preview };
  } catch (error) {
    // نخلي الطبقة الأعلى (globalErrorHandler) تتصرف
    error.source = "sendEmailServices";
    throw error;
  }
};

console.log(
  "Using from:",
  process.env.FROM_EMAIL || process.env.EMAIL_USER
);

// 🔔 Event-driven API
emitter.on("sendEmail", async (payload) => {
  try {
    // تحقق خفيف
    if (!payload?.to || !payload?.subject) {
      console.warn("⚠️ emitter sendEmail: missing 'to' or 'subject'");
      return;
    }
    await sendEmailServices(payload);
  } catch (e) {
    console.error("❌ Error inside emitter listener:", e);
  }
});
