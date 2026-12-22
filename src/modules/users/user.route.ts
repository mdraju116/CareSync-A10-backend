import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import { getAdminUsersController, getOwnProfileController, updateAdminUserController, updateOwnProfileController, uploadOwnAvatarController } from "./user.controller.js";

export const userRouter = Router();

userRouter.get("/admin", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(getAdminUsersController));
userRouter.patch("/:userId/admin", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(updateAdminUserController));
userRouter.get("/me", asyncHandler(authenticate), asyncHandler(getOwnProfileController));
userRouter.patch("/me", asyncHandler(authenticate), asyncHandler(updateOwnProfileController));
userRouter.post("/me/avatar", createRateLimiter(5, 15 * 60 * 1000), asyncHandler(authenticate), asyncHandler(uploadOwnAvatarController));
