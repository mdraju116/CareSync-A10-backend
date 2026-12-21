import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate } from "./auth.middleware.js";
import {
  googleLoginController,
  loginController,
  logoutController,
  registerController,
  sessionController,
} from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/register", asyncHandler(registerController));
authRouter.post("/login", asyncHandler(loginController));
authRouter.post("/google", asyncHandler(googleLoginController));
authRouter.get("/me", asyncHandler(authenticate), asyncHandler(sessionController));
authRouter.post("/logout", logoutController);
