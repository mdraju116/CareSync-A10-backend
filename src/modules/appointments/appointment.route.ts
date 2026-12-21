import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import {
  bookAppointmentController,
  cancelAppointmentController,
  updateAppointmentStatusController,
} from "./appointment.controller.js";

export const appointmentRouter = Router();

appointmentRouter.post("/", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(bookAppointmentController));
appointmentRouter.patch("/:appointmentId/cancel", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(cancelAppointmentController));
appointmentRouter.patch("/:appointmentId/status", asyncHandler(authenticate), authorizeRoles("Operator", "Admin"), asyncHandler(updateAppointmentStatusController));
