import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import { initiatePaymentController, paymentCallbackController } from "./payment.controller.js";

export const paymentRouter = Router();

paymentRouter.post("/initiate", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(initiatePaymentController));
paymentRouter.post("/callback/:kind", asyncHandler(paymentCallbackController));
paymentRouter.get("/callback/:kind", asyncHandler(paymentCallbackController));
