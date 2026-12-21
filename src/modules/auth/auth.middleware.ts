import type { Request, Response, NextFunction, RequestHandler } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { getSessionUser, type UserRole } from "./auth.service.js";

export async function authenticate(request: Request, _response: Response, next: NextFunction): Promise<void> {
  const token = request.cookies?.caresync_session;
  if (typeof token !== "string") {
    next(new ApiError(401, "Authentication is required."));
    return;
  }

  try {
    request.authUser = await getSessionUser(token);
    next();
  } catch (error) {
    next(error);
  }
}

export function authorizeRoles(...allowedRoles: UserRole[]): RequestHandler {
  return (request, _response, next) => {
    if (!request.authUser) {
      next(new ApiError(401, "Authentication is required."));
      return;
    }

    if (!allowedRoles.includes(request.authUser.role)) {
      next(new ApiError(403, "You do not have permission to access this resource."));
      return;
    }

    next();
  };
}
