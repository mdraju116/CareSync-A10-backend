import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import { abandonPendingAppointmentCheckoutController, initiatePaymentController, listAdminPaymentsController, listMyPaymentsController, listOperatorPaymentsController, paymentCallbackController } from "./payment.controller.js";

export const paymentRouter = Router();

paymentRouter.get("/admin", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(listAdminPaymentsController));
paymentRouter.get("/operator", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(listOperatorPaymentsController));
paymentRouter.get("/my", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(listMyPaymentsController));
paymentRouter.post("/initiate", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(initiatePaymentController));
paymentRouter.post("/:appointmentId/abandon", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(abandonPendingAppointmentCheckoutController));
paymentRouter.post("/callback/:kind", asyncHandler(paymentCallbackController));
paymentRouter.get("/callback/:kind", asyncHandler(paymentCallbackController));
