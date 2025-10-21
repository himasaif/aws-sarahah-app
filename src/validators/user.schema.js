// MODULES/USERS/validation/user.schema.js
import Joi from "joi";

// ✏️ تحديث بيانات المستخدم
export const UpdateProfileSchema = {
  body: Joi.object({
    username: Joi.string().min(3).max(30).messages({
      "string.min": "Username must be at least 3 characters",
      "string.max": "Username must be less than 30 characters",
    }),

    phone: Joi.string()
      .pattern(/^01[0-9]{9}$/)
      .messages({
        "string.pattern.base": "Invalid Egyptian phone number",
      }),

    age: Joi.number().min(10).max(120).messages({
      "number.min": "Age must be at least 10",
      "number.max": "Age cannot exceed 120",
    }),

    profileImage: Joi.string().uri().optional(),
  }),
};

// 🔑 تحديث كلمة المرور
export const UpdatePasswordSchema = {
  body: Joi.object({
    oldPassword: Joi.string().required().messages({
      "string.empty": "Old password is required",
    }),
    newPassword: Joi.string()
      .pattern(
        new RegExp(
          "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[!@#$%^&*])[A-Za-z\\d!@#$%^&*]{8,}$"
        )
      )
      .required()
      .messages({
        "string.pattern.base":
          "New password must be strong (8+ chars, upper/lower/number/special)",
      }),
  }),
};
