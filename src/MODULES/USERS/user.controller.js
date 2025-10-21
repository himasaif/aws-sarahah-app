import { Router } from "express";
import * as userServices from "./services/user-services.js";
import { authenticationMiddleware } from "../../middleware/authintecation-middleware.js";
import { errorHandler } from "../../middleware/error-handling-middleware.js";

const userRouter = Router();

userRouter.get(
  "/profile",
  authenticationMiddleware(),
  errorHandler(userServices.getUserProfile)
);

userRouter.patch(
  "/update-password",
  authenticationMiddleware(),
  errorHandler(userServices.updatePassword)
);

userRouter.patch(
  "/update-profile",
  authenticationMiddleware(),
  errorHandler(userServices.updateProfile)
);

userRouter.get(
  "/all",
  authenticationMiddleware(),
  errorHandler(userServices.getAllUsers)
);

userRouter.delete(
  "/delete",
  authenticationMiddleware(),
  errorHandler(userServices.deleteUser)
);

export default userRouter;
