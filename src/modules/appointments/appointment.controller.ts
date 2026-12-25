import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { bookAppointment, cancelOwnAppointment, updateAppointmentStatus } from "./appointment.service.js";
import {
  createAppointmentSchema,
  rescheduleAppointmentSchema,
  createPrescriptionSchema,
  updateAppointmentProgressSchema,
  updateAppointmentStatusSchema,
  updateAttendanceSchema,
  updateConsultationSchema,
  uploadConsultationAttachmentSchema,
} from "./appointment.validation.js";
import {
  createPrescription,
  getAppointmentPatient,
  getAppointmentPrescription,
  listOperatorQueue,
  listPatientAppointments,
  rescheduleOperatorAppointment,
  updateAppointmentAttendance,
  updateAppointmentProgress,
  updateConsultationDetails,
  uploadConsultationAttachment,
  streamConsultationAttachment,
  removeConsultationAttachment,
} from "./appointment-management.service.js";
import { accessVideoConsultation, endVideoConsultation, startVideoConsultation } from "./appointment-video.service.js";

export async function bookAppointmentController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = createAppointmentSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Appointment details are invalid.", parsed.error.issues);
  const appointment = await bookAppointment(request.authUser.id, parsed.data.slotId);
  response.status(201).json(createApiResponse("Appointment booked.", appointment));
}


export async function cancelOwnAppointmentController(request: Request, response: Response): Promise<void> {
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

export async function listMyAppointmentsController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const completed = request.path.endsWith("/completed");
  const cancelled = request.path.endsWith("/cancelled");
  const appointments = await listPatientAppointments(request.authUser.id, completed, cancelled);
  const message = completed ? "Completed appointments loaded." : cancelled ? "Cancelled appointments loaded." : "Upcoming appointments loaded.";
  response.status(200).json(createApiResponse(message, appointments));
}

export async function listOperatorQueueController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const appointments = await listOperatorQueue(request.authUser.id);
  response.status(200).json(createApiResponse("Operator appointment queue loaded.", appointments));
}

export async function rescheduleAppointmentController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = rescheduleAppointmentSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Reschedule details are invalid.", parsed.error.issues);
  const appointment = await rescheduleOperatorAppointment(
    request.authUser.id,
    String(request.params.appointmentId),
    parsed.data.slotId,
  );
  response.status(200).json(createApiResponse("Appointment rescheduled.", appointment));
}

export async function getAppointmentPatientController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const patient = await getAppointmentPatient(request.authUser.id, String(request.params.appointmentId));
  response.status(200).json(createApiResponse("Appointment patient loaded.", patient));
}

export async function updateAppointmentProgressController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = updateAppointmentProgressSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Appointment progress is invalid.", parsed.error.issues);
  const appointment = await updateAppointmentProgress(request.authUser.id, String(request.params.appointmentId), parsed.data.status);
  response.status(200).json(createApiResponse("Appointment progress updated.", appointment));
}

export async function updateAppointmentAttendanceController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = updateAttendanceSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Attendance value is invalid.", parsed.error.issues);
  const appointment = await updateAppointmentAttendance(request.authUser.id, String(request.params.appointmentId), parsed.data.attendance);
  response.status(200).json(createApiResponse("Appointment attendance updated.", appointment));
}

export async function updateConsultationDetailsController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = updateConsultationSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Consultation details are invalid.", parsed.error.issues);
  const appointment = await updateConsultationDetails(request.authUser.id, String(request.params.appointmentId), parsed.data);
  response.status(200).json(createApiResponse("Consultation details updated.", appointment));
}

export async function uploadConsultationAttachmentController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = uploadConsultationAttachmentSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Consultation attachment details are invalid.", parsed.error.issues);
  const attachment = await uploadConsultationAttachment(request.authUser.id, String(request.params.appointmentId), parsed.data);
  response.status(201).json(createApiResponse("Consultation attachment uploaded.", attachment));
}

export async function downloadConsultationAttachmentController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  await streamConsultationAttachment(request.authUser.id, String(request.params.appointmentId), String(request.params.attachmentId), response);
}

export async function removeConsultationAttachmentController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  await removeConsultationAttachment(request.authUser.id, String(request.params.appointmentId), String(request.params.attachmentId));
  response.status(200).json(createApiResponse("Consultation attachment removed.", null));
}
export async function createPrescriptionController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = createPrescriptionSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Prescription details are invalid.", parsed.error.issues);
  const result = await createPrescription(request.authUser.id, String(request.params.appointmentId), parsed.data);
  response.status(201).json(createApiResponse("Prescription issued.", result));
}

export async function getPrescriptionController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const prescription = await getAppointmentPrescription(
    request.authUser.id,
    request.authUser.role,
    String(request.params.appointmentId),
  );
  response.status(200).json(createApiResponse("Prescription loaded.", prescription));
}

export async function startVideoConsultationController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const access = await startVideoConsultation(request.authUser, String(request.params.appointmentId));
  response.status(200).json(createApiResponse("Video consultation started.", access));
}

export async function accessVideoConsultationController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const access = await accessVideoConsultation(request.authUser, String(request.params.appointmentId));
  response.status(200).json(createApiResponse("Video consultation access granted.", access));
}

export async function endVideoConsultationController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const result = await endVideoConsultation(request.authUser, String(request.params.appointmentId));
  response.status(200).json(createApiResponse("Video consultation ended.", result));
}
