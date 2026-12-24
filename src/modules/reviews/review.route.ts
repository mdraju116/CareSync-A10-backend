import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import { createReviewController, listDoctorReviewsController, listMyReviewsController, listPublicReviewsController } from "./review.controller.js";

export const reviewRouter = Router();

reviewRouter.get("/", asyncHandler(listPublicReviewsController));
reviewRouter.get("/my", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(listMyReviewsController));
reviewRouter.post("/", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(createReviewController));
reviewRouter.get("/doctor/:doctorId", asyncHandler(listDoctorReviewsController));
