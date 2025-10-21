
import { BlackListTokens } from "../DB/models/black-list-models.js";
import { User } from "../DB/models/user-models.js";
import jwt from "jsonwebtoken";


export const authenticationMiddleware = () => {
  return async (req, res, next) => {
    try {
      console.log("🟢 Middleware started");

      // كل الهيدرز المرسلة
      console.log("Headers received:", req.headers);

      // ✅ التعامل مع جميع الحالات (Bearer + accessToken + accesstoken)
      let accesstoken = null;

      if (req.headers.authorization) {
        // حالة الـ Bearer
        const parts = req.headers.authorization.split(" ");
        if (parts.length === 2 && parts[0] === "Bearer") {
          accesstoken = parts[1];
        }
      }

      // حالة token مباشر بدون Bearer
      accesstoken =
        accesstoken ||
        req.headers.accesstoken ||
        req.headers.accessToken ||
        req.headers.token;

      console.log("🔹 Extracted Token:", accesstoken);

      if (!accesstoken) {
        console.log("🚫 No token found in headers!");
        return res.status(401).json({ message: "Please login first" });
      }

      // ✅ فك التوكن باستخدام مفتاح الـ Access
      const decodedToken = jwt.verify(
        accesstoken,
        process.env.JWT_SECRET_LOGIN
      );

      console.log("✅ Decoded Token:", decodedToken);

      // ✅ تحقق من البلاك ليست
      const blacklistToken = await BlackListTokens.findOne({
        tokenId: decodedToken.jti,
      });
      if (blacklistToken) {
        console.log("🚫 Token is blacklisted!");
        return res
          .status(401)
          .json({ message: "Token is blacklisted. Please login again." });
      }

      // ✅ جلب المستخدم
      const user = await User.findById(decodedToken._id || decodedToken.id).select(
        "-password -__v"
      );

      if (!user) {
        console.log("🚫 User not found in DB!");
        return res.status(404).json({ message: "User not found" });
      }

      // ✅ تمرير المستخدم للراوت
      req.loggedUser = user;
      req.loggedUser.token = {
        tokenId: decodedToken.jti,
        expiryDate: decodedToken.exp,
      };

      console.log("✅ Attached loggedUser:", req.loggedUser);
      next();
    } catch (error) {
      console.error("❌ Middleware Error:", error);

      if (error.name === "TokenExpiredError") {
        return res.status(401).json({ message: "Token expired" });
      }

      return res.status(500).json({ message: "Internal server error" });
    }
  };
};
