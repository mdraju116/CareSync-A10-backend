import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import { adminAnalyticsController, operatorAnalyticsController } from "./analytics.controller.js";

export const analyticsRouter = Router();

analyticsRouter.get("/operator", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(operatorAnalyticsController));
analyticsRouter.get("/admin", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(adminAnalyticsController));
