import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { bookAppointment, cancelOwnAppointment, updateAppointmentStatus } from "./appointment.service.js";
import { createAppointmentSchema, updateAppointmentStatusSchema } from "./appointment.validation.js";

export async function bookAppointmentController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = createAppointmentSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Appointment details are invalid.", parsed.error.issues);
  const appointment = await bookAppointment(request.authUser.id, parsed.data.slotId);
  response.status(201).json(createApiResponse("Appointment booked.", appointment));
}

export async function cancelAppointmentController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const appointment = await cancelOwnAppointment(request.authUser.id, String(request.params.appointmentId));
  response.status(200).json(createApiResponse("Appointment cancelled.", appointment));
}

export async function updateAppointmentStatusController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = updateAppointmentStatusSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Appointment status is invalid.", parsed.error.issues);
  const operatorUserId = request.authUser.role === "Operator" ? request.authUser.id : undefined;
  const appointment = await updateAppointmentStatus(String(request.params.appointmentId), parsed.data.status, operatorUserId);
  response.status(200).json(createApiResponse("Appointment status updated.", appointment));
}
