import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { createReviewSchema } from "./review.validation.js";
import { createReview, listDoctorReviews } from "./review.service.js";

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
