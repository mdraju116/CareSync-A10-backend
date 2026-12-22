import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import { createReviewController, listDoctorReviewsController } from "./review.controller.js";

export const reviewRouter = Router();

reviewRouter.post("/", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(createReviewController));
reviewRouter.get("/doctor/:doctorId", asyncHandler(listDoctorReviewsController));
