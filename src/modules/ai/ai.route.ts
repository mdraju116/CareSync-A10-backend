import { Router } from "express";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { chatController } from "./ai.controller.js";

export const aiRouter = Router();

aiRouter.post("/chat", createRateLimiter(20, 15 * 60 * 1000), asyncHandler(chatController));
