import { Router } from "express";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { createSupportTicketController } from "./contact.controller.js";

export const contactRouter = Router();

contactRouter.post("/", createRateLimiter(5, 15 * 60 * 1000), asyncHandler(createSupportTicketController));
