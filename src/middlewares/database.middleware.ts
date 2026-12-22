import type { RequestHandler } from "express";
import { connectDatabase } from "../config/database.js";
import { createApiErrorResponse } from "../utils/ApiResponse.js";

export const requireDatabaseConnection: RequestHandler = async (_request, response, next) => {
  try {
    await connectDatabase();
    next();
  } catch {
    response.status(503).json(
      createApiErrorResponse("CareSync data services are temporarily unavailable. Please try again shortly."),
    );
  }
};
