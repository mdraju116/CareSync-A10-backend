import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import {
  bookAppointmentController,
  cancelOwnAppointmentController,

  createPrescriptionController,
  getAppointmentPatientController,
  getPrescriptionController,
  listMyAppointmentsController,
  listOperatorQueueController,
  rescheduleAppointmentController,
  updateAppointmentStatusController,
  updateAppointmentAttendanceController,
  updateAppointmentProgressController,
  updateConsultationDetailsController,
  uploadConsultationAttachmentController,
  downloadConsultationAttachmentController,
  removeConsultationAttachmentController,
  startVideoConsultationController,
  accessVideoConsultationController,
  endVideoConsultationController,
} from "./appointment.controller.js";

export const appointmentRouter = Router();

appointmentRouter.post("/", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(bookAppointmentController));
appointmentRouter.get("/my/upcoming", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(listMyAppointmentsController));
appointmentRouter.get("/my/completed", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(listMyAppointmentsController));
appointmentRouter.get("/my/cancelled", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(listMyAppointmentsController));
appointmentRouter.patch("/:appointmentId/cancel", asyncHandler(authenticate), authorizeRoles("User"), asyncHandler(cancelOwnAppointmentController));
appointmentRouter.get("/operator/queue", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(listOperatorQueueController));
appointmentRouter.patch("/:appointmentId/reschedule", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(rescheduleAppointmentController));

appointmentRouter.patch("/:appointmentId/status", asyncHandler(authenticate), authorizeRoles("Operator", "Admin"), asyncHandler(updateAppointmentStatusController));
appointmentRouter.get("/:appointmentId/patient", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(getAppointmentPatientController));
appointmentRouter.patch("/:appointmentId/progress", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(updateAppointmentProgressController));
appointmentRouter.patch("/:appointmentId/attendance", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(updateAppointmentAttendanceController));
appointmentRouter.post("/:appointmentId/consultation/attachments", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(uploadConsultationAttachmentController));
appointmentRouter.get("/:appointmentId/consultation/attachments/:attachmentId", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(downloadConsultationAttachmentController));
appointmentRouter.delete("/:appointmentId/consultation/attachments/:attachmentId", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(removeConsultationAttachmentController));
appointmentRouter.patch("/:appointmentId/consultation", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(updateConsultationDetailsController));
appointmentRouter.post("/:appointmentId/prescription", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(createPrescriptionController));
appointmentRouter.get("/:appointmentId/prescription", asyncHandler(authenticate), authorizeRoles("User", "Operator", "Admin"), asyncHandler(getPrescriptionController));
appointmentRouter.post("/:appointmentId/video/start", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(startVideoConsultationController));
appointmentRouter.post("/:appointmentId/video/access", asyncHandler(authenticate), authorizeRoles("User", "Operator"), asyncHandler(accessVideoConsultationController));
appointmentRouter.post("/:appointmentId/video/end", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(endVideoConsultationController));
