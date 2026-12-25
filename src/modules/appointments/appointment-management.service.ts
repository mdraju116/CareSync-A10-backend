import mongoose from "mongoose";
import type { Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Prescription } from "../prescriptions/prescription.model.js";
import { Slot } from "../slots/slot.model.js";
import { Payment } from "../payments/payment.model.js";
import { Appointment, type AppointmentStatus } from "./appointment.model.js";
import type { CreatePrescriptionInput, UpdateConsultationInput, UploadConsultationAttachmentInput } from "./appointment.validation.js";

async function getDoctorForOperator(userId: string) {
  const doctor = await Doctor.findOne({ user: userId });
  if (!doctor) throw new ApiError(404, "Doctor profile was not found for this account.");
  return doctor;
}

async function getOwnedAppointment(userId: string, appointmentId: string) {
  if (!/^[a-f\d]{24}$/i.test(appointmentId)) throw new ApiError(400, "Appointment ID is invalid.");
  const doctor = await getDoctorForOperator(userId);
  const appointment = await Appointment.findOne({ _id: appointmentId, doctor: doctor._id });
  if (!appointment) throw new ApiError(404, "Appointment was not found for this doctor.");
  return appointment;
}

export async function listPatientAppointments(patientId: string, completed: boolean, cancelled = false) {
  const statuses: AppointmentStatus[] = completed ? ["Completed"] : cancelled ? ["Cancelled"] : ["Confirmed", "In-Progress"];
  const filter: Record<string, unknown> = { patient: patientId, status: { $in: statuses } };
  if (cancelled) {
    const paidAppointmentIds = await Payment.distinct("appointment", { patient: patientId, status: "Paid" });
    if (!paidAppointmentIds.length) return [];
    filter._id = { $in: paidAppointmentIds };
  }
  return Appointment.find(filter)
    .select("-consultationNotes -attachments -videoConsultation.roomName")
    .sort({ date: 1, startTime: 1 })
    .populate({
      path: "doctor",
      select: "user specialty clinicName location department",
      populate: [
        { path: "user", select: "name" },
        { path: "department", select: "name" },
      ],
    })
    .populate("slot", "date startTime endTime mode");
}

export async function listOperatorQueue(userId: string) {
  const doctor = await getDoctorForOperator(userId);
  return Appointment.find({ doctor: doctor._id, status: { $in: ["Confirmed", "In-Progress", "Completed"] } })
    .select("-videoConsultation.roomName")
    .sort({ date: 1, startTime: 1 })
    .populate("patient", "name email phone avatarUrl")
    .populate("slot", "date startTime endTime mode");
}

export async function rescheduleOperatorAppointment(userId: string, appointmentId: string, slotId: string) {
  if (!/^[a-f\d]{24}$/i.test(slotId)) throw new ApiError(400, "Slot ID is invalid.");
  const appointment = await getOwnedAppointment(userId, appointmentId);
  if (appointment.status !== "Confirmed") {
    throw new ApiError(409, "Only confirmed appointments can be rescheduled.");
  }
  if (appointment.consultationFee > 0 && !(await Payment.exists({ appointment: appointment._id, status: "Paid" }))) {
    throw new ApiError(409, "Only payment-verified appointments can be rescheduled.");
  }
  if (appointment.slot.toString() === slotId) return appointment;
  const currentSlot = await Slot.findById(appointment.slot).select("mode");
  if (!currentSlot) throw new ApiError(409, "The current appointment slot could not be found.");

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const targetSlot = await Slot.findOne({ _id: slotId, doctor: appointment.doctor, mode: currentSlot.mode, isBooked: false }).session(session);
      if (!targetSlot) throw new ApiError(409, `Choose an available ${currentSlot.mode} slot from your schedule.`);

      const overlap = await Appointment.findOne({
        _id: { $ne: appointment._id },
        doctor: appointment.doctor,
        date: targetSlot.date,
        status: { $in: ["Pending", "Confirmed", "In-Progress"] },
        startTime: { $lt: targetSlot.endTime },
        endTime: { $gt: targetSlot.startTime },
      }).session(session);
      if (overlap) throw new ApiError(409, "This slot overlaps another appointment.");

      const claimedSlot = await Slot.findOneAndUpdate(
        { _id: targetSlot._id, doctor: appointment.doctor, mode: currentSlot.mode, isBooked: false },
        { $set: { isBooked: true } },
        { returnDocument: "after", session },
      );
      if (!claimedSlot) throw new ApiError(409, "This slot is no longer available.");

      const updated = await Appointment.findOneAndUpdate(
        { _id: appointment._id, doctor: appointment.doctor, status: "Confirmed", slot: appointment.slot },
        { $set: { slot: claimedSlot._id, date: claimedSlot.date, startTime: claimedSlot.startTime, endTime: claimedSlot.endTime, rescheduledAt: new Date() } },
        { returnDocument: "after", runValidators: true, session },
      );
      if (!updated) throw new ApiError(409, "Appointment changed; reload and try again.");

      await Slot.updateOne({ _id: appointment.slot, isBooked: true }, { $set: { isBooked: false } }, { session });
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      throw new ApiError(409, "This slot is already booked.");
    }
    throw error;
  } finally {
    await session.endSession();
  }
  return Appointment.findById(appointment._id).populate("slot", "date startTime endTime mode");
}

export async function getAppointmentPatient(userId: string, appointmentId: string) {
  const appointment = await getOwnedAppointment(userId, appointmentId);
  await appointment.populate("patient", "name email phone avatarUrl");
  return appointment.patient;
}

export async function updateAppointmentProgress(userId: string, appointmentId: string, nextStatus: "In-Progress" | "Completed") {
  const appointment = await getOwnedAppointment(userId, appointmentId);
  const allowed = nextStatus === "In-Progress"
    ? ["Confirmed"]
    : ["In-Progress"];
  if (!allowed.includes(appointment.status)) {
    if (appointment.status === nextStatus) return appointment;
    throw new ApiError(409, `Appointment cannot transition from ${appointment.status} to ${nextStatus}.`);
  }
  if (nextStatus === "Completed" && appointment.videoConsultation?.startedAt && !appointment.videoConsultation.endedAt) {
    const slot = await Slot.findById(appointment.slot).select("mode");
    if (slot?.mode === "Online") throw new ApiError(409, "End the active video consultation before completing this appointment.");
  }

  const updated = await Appointment.findOneAndUpdate(
    { _id: appointment._id, status: appointment.status },
    { $set: { status: nextStatus } },
    { returnDocument: "after", runValidators: true },
  );
  if (!updated) throw new ApiError(409, "Appointment status changed; reload and try again.");
  return updated;
}

export async function updateAppointmentAttendance(userId: string, appointmentId: string, attendance: "Attended" | "NoShow") {
  const appointment = await getOwnedAppointment(userId, appointmentId);
  if (!["Confirmed", "In-Progress"].includes(appointment.status)) {
    throw new ApiError(409, "Attendance can only be updated after payment confirms the appointment.");
  }
  appointment.attendance = attendance;
  await appointment.save();
  return appointment;
}

export async function updateConsultationDetails(userId: string, appointmentId: string, input: UpdateConsultationInput) {
  const appointment = await getOwnedAppointment(userId, appointmentId);
  if (!["In-Progress", "Completed"].includes(appointment.status)) {
    throw new ApiError(409, "Consultation details can only be added while in progress or after completion.");
  }
  if (input.consultationNotes !== undefined) appointment.consultationNotes = input.consultationNotes;
  await appointment.save();
  return appointment;
}

const consultationAttachmentBucketName = "consultationAttachments";
const maxConsultationAttachmentBytes = 4 * 1024 * 1024;

function databaseGridFsBucket() {
  const database = mongoose.connection.db;
  if (!database) throw new ApiError(503, "File storage is not available.");
  return new mongoose.mongo.GridFSBucket(database, { bucketName: consultationAttachmentBucketName });
}

function hasExpectedFileSignature(buffer: Buffer, contentType: UploadConsultationAttachmentInput["contentType"]): boolean {
  if (contentType === "application/pdf") return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  if (contentType === "image/jpeg") return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
}

function safeAttachmentFileName(fileName: string): string {
  return fileName.replace(/[\/\\\x00-\x1f\x7f]/g, "_").trim().slice(0, 255) || "consultation-attachment";
}

export async function uploadConsultationAttachment(userId: string, appointmentId: string, input: UploadConsultationAttachmentInput) {
  const appointment = await getOwnedAppointment(userId, appointmentId);
  if (!["In-Progress", "Completed"].includes(appointment.status)) {
    throw new ApiError(409, "Attachments can only be added during an active or completed consultation.");
  }
  if (appointment.attachments.length >= 10) throw new ApiError(409, "An appointment can have up to 10 consultation attachments.");
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(input.dataBase64)) {
    throw new ApiError(400, "The uploaded file data is invalid.");
  }

  const buffer = Buffer.from(input.dataBase64, "base64");
  if (buffer.length < 1 || buffer.length > maxConsultationAttachmentBytes) {
    throw new ApiError(400, "Each consultation attachment must be 4 MB or smaller.");
  }
  if (!hasExpectedFileSignature(buffer, input.contentType)) {
    throw new ApiError(400, "The file contents do not match the selected PDF or image type.");
  }

  const fileName = safeAttachmentFileName(input.fileName);
  const bucket = databaseGridFsBucket();
  const upload = bucket.openUploadStream(fileName, {
    metadata: {
      appointmentId: String(appointment._id),
      doctorId: String(appointment.doctor),
      uploadedBy: userId,
      fileName,
      contentType: input.contentType,
      sizeBytes: buffer.length,
    },
  });
  await new Promise<void>((resolve, reject) => {
    upload.once("error", reject);
    upload.once("finish", resolve);
    upload.end(buffer);
  });

  const attachment = {
    fileName,
    url: "/appointments/" + String(appointment._id) + "/consultation/attachments/" + String(upload.id),
    contentType: input.contentType,
    sizeBytes: buffer.length,
  };
  try {
    const updated = await Appointment.findOneAndUpdate(
      { _id: appointment._id, doctor: appointment.doctor, status: { $in: ["In-Progress", "Completed"] } },
      { $push: { attachments: attachment } },
      { returnDocument: "after", runValidators: true },
    );
    if (!updated) throw new ApiError(409, "Appointment changed; reload and try again.");
  } catch (error) {
    await bucket.delete(upload.id).catch(() => undefined);
    throw error;
  }
  return attachment;
}

export async function streamConsultationAttachment(userId: string, appointmentId: string, attachmentId: string, response: Response): Promise<void> {
  const appointment = await getOwnedAppointment(userId, appointmentId);
  if (!mongoose.Types.ObjectId.isValid(attachmentId)) throw new ApiError(404, "Consultation attachment was not found.");
  const attachmentPath = "/appointments/" + String(appointment._id) + "/consultation/attachments/" + attachmentId;
  if (!appointment.attachments.some((attachment) => attachment.url === attachmentPath)) {
    throw new ApiError(404, "Consultation attachment was not found for this appointment.");
  }

  const bucket = databaseGridFsBucket();
  const [file] = await bucket.find({
    _id: new mongoose.Types.ObjectId(attachmentId),
    "metadata.appointmentId": String(appointment._id),
    "metadata.doctorId": String(appointment.doctor),
  }).limit(1).toArray();
  if (!file) throw new ApiError(404, "Consultation attachment was not found.");

  const fileName = safeAttachmentFileName(String(file.metadata?.fileName || file.filename));
  response.setHeader("Content-Type", String(file.metadata?.contentType || "application/octet-stream"));
  response.setHeader("Content-Disposition", "attachment; filename=" + JSON.stringify(fileName));
  response.setHeader("Content-Length", file.length);
  response.setHeader("Cache-Control", "private, no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");
  const download = bucket.openDownloadStream(file._id);
  download.on("error", () => response.destroy());
  download.pipe(response);
}

export async function removeConsultationAttachment(userId: string, appointmentId: string, attachmentId: string) {
  const appointment = await getOwnedAppointment(userId, appointmentId);
  if (!mongoose.Types.ObjectId.isValid(attachmentId)) throw new ApiError(404, "Consultation attachment was not found.");
  const attachmentPath = "/appointments/" + String(appointment._id) + "/consultation/attachments/" + attachmentId;
  if (!appointment.attachments.some((attachment) => attachment.url === attachmentPath)) {
    throw new ApiError(404, "Consultation attachment was not found for this appointment.");
  }

  const bucket = databaseGridFsBucket();
  const fileId = new mongoose.Types.ObjectId(attachmentId);
  const [file] = await bucket.find({
    _id: fileId,
    "metadata.appointmentId": String(appointment._id),
    "metadata.doctorId": String(appointment.doctor),
  }).limit(1).toArray();
  if (!file) throw new ApiError(404, "Consultation attachment was not found.");

  await bucket.delete(fileId);
  await Appointment.updateOne(
    { _id: appointment._id, doctor: appointment.doctor },
    { $pull: { attachments: { url: attachmentPath } } },
  );
}
export async function createPrescription(userId: string, appointmentId: string, input: CreatePrescriptionInput) {
  const appointment = await getOwnedAppointment(userId, appointmentId);
  if (!["In-Progress", "Completed"].includes(appointment.status)) {
    throw new ApiError(409, "A prescription can only be issued during an active or completed consultation.");
  }
  const issuedCount = await Prescription.countDocuments({ appointment: appointment._id });
  if (issuedCount >= 2) throw new ApiError(409, "This appointment already has the maximum of 2 prescriptions.");

  const prescription = await Prescription.create({
    appointment: appointment._id,
    patient: appointment.patient,
    doctor: appointment.doctor,
    ...input,
  });
  return { prescription, prescriptionCount: issuedCount + 1 };
}
export async function getAppointmentPrescription(viewerId: string, viewerRole: "Admin" | "Operator" | "User", appointmentId: string) {
  if (!/^[a-f\d]{24}$/i.test(appointmentId)) throw new ApiError(400, "Appointment ID is invalid.");
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw new ApiError(404, "Appointment was not found.");

  if (viewerRole === "User" && appointment.patient.toString() !== viewerId) {
    throw new ApiError(404, "Appointment was not found.");
  }
  if (viewerRole === "Operator") {
    const doctor = await Doctor.findOne({ _id: appointment.doctor, user: viewerId });
    if (!doctor) throw new ApiError(404, "Appointment was not found.");
  }

  const prescriptions = await Prescription.find({ appointment: appointment._id })
    .sort({ createdAt: 1 })
    .populate("patient", "name email")
    .populate({
      path: "doctor",
      select: "specialty clinicName location registrationNumber",
      populate: { path: "user", select: "name" },
    });
  if (!prescriptions.length) throw new ApiError(404, "Prescription was not found.");
  return prescriptions;
}
