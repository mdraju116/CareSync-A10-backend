import type { ErrorRequestHandler } from "express";
import { ApiError } from "../utils/ApiError.js";
import { createApiErrorResponse } from "../utils/ApiResponse.js";

export const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
  if (error instanceof ApiError) {
    response.status(error.statusCode).json(createApiErrorResponse(error.message, error.details));
    return;
  }

  if (
    error instanceof SyntaxError &&
    "status" in error &&
    error.status === 400 &&
    "type" in error &&
    error.type === "entity.parse.failed"
  ) {
    response.status(400).json(createApiErrorResponse("Request body contains invalid JSON."));
    return;
  }

  if (error instanceof Error) {
    console.error("Unhandled request error:", error.message);
  } else {
    console.error("Unhandled request error:", error);
  }

  response.status(500).json(createApiErrorResponse("Internal server error."));
};
