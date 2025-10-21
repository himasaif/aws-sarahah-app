import { Router } from "express";
import * as authintacion from "./Services/authentication.service.js";
import { validationMiddleware } from "../middleware/validation-middelware.js";
import * as valdationSchema from "../validators/auth.schema.js";
import { errorHandler } from "../middleware/error-handling-middleware.js";

const authRouter = Router();

authRouter.post("/signup",
  validationMiddleware(valdationSchema.SignUpSchema),
  errorHandler(authintacion.signup)
);

authRouter.post("/login",
  validationMiddleware(valdationSchema.LoginSchema),
  errorHandler(authintacion.loginService)
);

authRouter.get("/verifyEmail/:token",
  errorHandler(authintacion.verifyEmail)
);

authRouter.post("/refresh-token",
  validationMiddleware(valdationSchema.RefreshSchema),
  errorHandler(authintacion.refreshTokenService)
);

authRouter.post("/signout",
  validationMiddleware(valdationSchema.LogoutSchema),
  errorHandler(authintacion.SignOutService)
);

authRouter.post("/forgotPassword",
  validationMiddleware(valdationSchema.ForgotPasswordSchema),
  errorHandler(authintacion.forgotPassword)
);

authRouter.post("/resetPassword",
  validationMiddleware(valdationSchema.ResetPasswordOtpSchema),
  errorHandler(authintacion.resetPasswordService)
);


export default authRouter;
