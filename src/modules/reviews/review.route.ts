import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import { createReviewController, listDoctorReviewsController, listMyReviewsController, listPendingReviewRequestsController, listPublicReviewsController, updateReviewStatusController } from "./review.controller.js";

export const reviewRouter = Router();

reviewRouter.get("/", asyncHandler(listPublicReviewsController));
reviewRouter.get("/admin/requests", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(listPendingReviewRequestsController));
reviewRouter.patch("/admin/:reviewId/status", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(updateReviewStatusController));
reviewRouter.get("/my", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(listMyReviewsController));
reviewRouter.post("/", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(createReviewController));
reviewRouter.get("/doctor/:doctorId", asyncHandler(listDoctorReviewsController));
