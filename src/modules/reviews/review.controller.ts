import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { createReviewSchema, updateReviewStatusSchema } from "./review.validation.js";
import { createReview, listDoctorReviews, listMyReviews, listPendingReviewRequests, listPublicReviews, updateReviewStatus } from "./review.service.js";

export async function createReviewController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = createReviewSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Review details are invalid.", parsed.error.issues);
  const review = await createReview(request.authUser.id, parsed.data);
  response.status(201).json(createApiResponse("Review submitted.", review));
}

export async function listDoctorReviewsController(request: Request, response: Response): Promise<void> {
  const result = await listDoctorReviews(String(request.params.doctorId));
  response.status(200).json(createApiResponse("Doctor reviews loaded.", result));
}

export async function listPublicReviewsController(request: Request, response: Response): Promise<void> {
  const page = Number(request.query.page ?? 1);
  const limit = Number(request.query.limit ?? 12);
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
    throw new ApiError(400, "Review page and limit are invalid.");
  }
  const result = await listPublicReviews(page, limit);
  response.status(200).json(createApiResponse("Patient reviews loaded.", result));
}

export async function listMyReviewsController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const reviews = await listMyReviews(request.authUser.id);
  response.status(200).json(createApiResponse("Your reviews loaded.", reviews));
}
export async function listPendingReviewRequestsController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const page = Number(request.query.page ?? 1);
  const limit = Number(request.query.limit ?? 25);
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
    throw new ApiError(400, "Review request pagination is invalid.");
  }
  const result = await listPendingReviewRequests(page, limit);
  response.status(200).json(createApiResponse("Pending review requests loaded.", result));
}

export async function updateReviewStatusController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = updateReviewStatusSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Review status is invalid.", parsed.error.issues);
  const reviewId = typeof request.params.reviewId === "string" ? request.params.reviewId : "";
  const review = await updateReviewStatus(reviewId, parsed.data.status);
  response.status(200).json(createApiResponse(`Review ${parsed.data.status.toLowerCase()}.`, review));
}