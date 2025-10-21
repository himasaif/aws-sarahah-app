// src/DB/models/user-models.js
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "userName is required"],
      trim: true,
      unique: [true, "userName is already taken"],
      minLength: [3, "user must be at least 3 characters"],
      maxLength: [20, "user must be at most 20 characters"],
    },

    email: {
      type: String,
      required: [true, "email is required"],
      unique: [true, "this email is already taken"],
      index: true,
      lowercase: true,   // نخزنها lowercase تلقائي
      trim: true,
    },

    password: {
      type: String,
      required: [true, "password is required"],
      minLength: [6, "password must be at least 6 characters"],
      select: false,     // نخفيها افتراضيًا (في login استخدم .select("+password"))
    },
    resetOtpHash:   { type: String, default: null, select: false }, // هاش للـ OTP
resetOtpExpires:{ type: Date,   default: null },                 // انتهاء صلاحية
resetOtpTries:  { type: Number, default: 0 },                    // عداد محاولات
resetOtpSentAt: { type: Date,   default: null },                 // آخر إرسال (للتبريد)
passwordChangedAt: { type: Date, default: null },
    age: {
      type: Number,
      required: true,
      min: [18, "age must be at least 18 years old"],
      max: [35, "age must be at most 35 years old"],
    },

    phone: {
      type: String,
      required: [true, "phone is required"],
    },

    profileImage: String,

    // إدارة الحالة
    isDeleted: { type: Boolean, default: false },

    // تفعيل الإيميل
   isEmailVerified: { type: Boolean, default: false },
    verifiedAt: { type: Date },            // نحدّثها عند التفعيل

    // إعادة التعيين بـ OTP
    resetOTP: { type: String },            // بنخزن الـ hash
    otpExpires: { type: Date },            // وقت انتهاء الـ OTP

    // لتجهيز إبطال التوكنات القديمة لو حبيت
    passwordChangedAt: { type: Date },

    // الدور
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        // إزالة الحقول الحسّاسة من الاستجابة
        delete ret.password;
        delete ret.resetOTP;
        delete ret.__v;
        return ret;
      },
    },
  }
);


export const User = mongoose.models.User || mongoose.model("User", userSchema);
export default User;
