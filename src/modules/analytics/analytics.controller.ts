import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { getAdminAnalytics, getOperatorAnalytics } from "./analytics.service.js";

export async function operatorAnalyticsController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const analytics = await getOperatorAnalytics(request.authUser.id);
  response.status(200).json(createApiResponse("Operator analytics loaded.", analytics));
}

export async function adminAnalyticsController(_request: Request, response: Response): Promise<void> {
  const analytics = await getAdminAnalytics();
  response.status(200).json(createApiResponse("Admin analytics loaded.", analytics));
}
