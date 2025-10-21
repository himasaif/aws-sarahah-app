  import Joi from "joi";

  export const SignUpSchema = {
    body: Joi.object({
      username: Joi.string()
        .min(3)
        .max(30)
        .required()
        .messages({
          "string.empty": "Username is required",
          "string.min": "Username must be at least 3 characters long",
          "string.max": "Username must be less than 30 characters",
        }),

      email: Joi.string()
        .email({ tlds: { allow: false } })
        .required()
        .messages({
          "string.email": "Please provide a valid email address",
          "string.empty": "Email is required",
        }),

      password: Joi.string()
        .pattern(
          new RegExp(
            "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[!@#$%^&*])[A-Za-z\\d!@#$%^&*]{8,}$"
          )
        )
        .required()
        .messages({
          "string.pattern.base":
            "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character",
          "string.empty": "Password is required",
        }),

      confirmPassword: Joi.any()
        .valid(Joi.ref("password"))
        .required()
        .messages({
          "any.only": "Passwords do not match",
          "any.required": "Confirm password is required",
        }),

      phone: Joi.string()
        .pattern(/^01[0-9]{9}$/)
        .required()
        .messages({
          "string.pattern.base":
            "Phone number must be a valid Egyptian number (e.g., 01012345678)",
          "string.empty": "Phone number is required",
        }),

      // ✅ أضفنا الـ age هنا
      age: Joi.number().min(10).max(120).required().messages({
        "number.base": "Age must be a number",
        "number.min": "Age must be at least 10",
        "number.max": "Age cannot exceed 120",
        "any.required": "Age is required",
      }),
    }),
  };

  export const LoginSchema = {
  body: Joi.object({
    email: Joi.string().email({ tlds: { allow: false } }).required(),
    password: Joi.string().required(),
  }),
};

export const RefreshSchema = {
  body: Joi.object({
    refreshToken: Joi.string().required(),
  }),
};

export const LogoutSchema = {
  headers: Joi.object({
    accesstoken: Joi.string().required(),
    refreshtoken: Joi.string().required(),
  }).unknown(true),
};

export const ForgotPasswordSchema = {
  body: Joi.object({
    email: Joi.string().email({ tlds: { allow: false } }).required(),
  }),
};



export const ResetPasswordOtpSchema = {
  body: Joi.object({
    email: Joi.string().email({ tlds: { allow: false } }).required(),
    otp: Joi.string().pattern(/^\d{6}$/).required()
      .messages({ "string.pattern.base": "OTP must be 6 digits" }),
    password: Joi.string().min(8).required(),
    confirmPassword: Joi.any().valid(Joi.ref("password")).required()
      .messages({ "any.only": "Passwords do not match" }),
  }),
};