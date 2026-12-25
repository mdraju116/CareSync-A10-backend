import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Prescription } from "../prescriptions/prescription.model.js";
import { Slot } from "../slots/slot.model.js";
import { Payment } from "../payments/payment.model.js";
import { Appointment, type AppointmentStatus } from "./appointment.model.js";
import type { CreatePrescriptionInput, UpdateConsultationInput } from "./appointment.validation.js";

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
  const statuses: AppointmentStatus[] = completed ? ["Completed"] : cancelled ? ["Cancelled"] : ["Pending", "Confirmed", "In-Progress"];
  return Appointment.find({ patient: patientId, status: { $in: statuses } })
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
  return Appointment.find({ doctor: doctor._id, status: { $in: ["Pending", "Confirmed", "In-Progress", "Completed"] } })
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
  if (input.attachments !== undefined) appointment.set("attachments", input.attachments);
  await appointment.save();
  return appointment;
}

export async function createPrescription(userId: string, appointmentId: string, input: CreatePrescriptionInput) {
  const appointment = await getOwnedAppointment(userId, appointmentId);
  if (!["In-Progress", "Completed"].includes(appointment.status)) {
    throw new ApiError(409, "A prescription can only be issued during an active or completed consultation.");
  }
  try {
    return await Prescription.create({
      appointment: appointment._id,
      patient: appointment.patient,
      doctor: appointment.doctor,
      ...input,
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      throw new ApiError(409, "A prescription already exists for this appointment.");
    }
    throw error;
  }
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

  const prescription = await Prescription.findOne({ appointment: appointment._id })
    .populate("patient", "name email")
    .populate("doctor", "specialty clinicName");
  if (!prescription) throw new ApiError(404, "Prescription was not found.");
  return prescription;
}
