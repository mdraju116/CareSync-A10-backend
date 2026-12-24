import { Router } from "express";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import { closeSupportRequestController, createSupportTicketController, listSupportRequestsController } from "./contact.controller.js";

export const contactRouter = Router();

contactRouter.get("/admin", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(listSupportRequestsController));
contactRouter.patch("/admin/:ticketId/close", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(closeSupportRequestController));
contactRouter.post("/", createRateLimiter(5, 15 * 60 * 1000), asyncHandler(createSupportTicketController));
