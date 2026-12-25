import { Types } from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Slot } from "../slots/slot.model.js";
import { User } from "../users/user.model.js";
import { Appointment } from "./appointment.model.js";
import { Payment } from "../payments/payment.model.js";

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export async function bookAppointment(patientId: string, slotId: string) {
  const slotObjectId = new Types.ObjectId(slotId);
  const slot = await Slot.findById(slotObjectId);
  if (!slot) throw new ApiError(404, "Slot was not found.");
  if (slot.isBooked || await Appointment.exists({ slot: slotObjectId, status: { $in: ["Pending", "Confirmed"] } })) {
    throw new ApiError(409, "This slot is already booked.");
  }

  const doctor = await Doctor.findOne({ _id: slot.doctor, status: "Approved", isVerified: true });
  if (!doctor) throw new ApiError(409, "This doctor is not currently available for booking.");
  if (!(await User.exists({ _id: doctor.user, isActive: true }))) {
    throw new ApiError(409, "This doctor is not currently available for booking.");
  }

  const overlappingAppointment = await Appointment.exists({
    doctor: doctor._id,
    date: slot.date,
    status: { $in: ["Pending", "Confirmed"] },
    startTime: { $lt: slot.endTime },
    endTime: { $gt: slot.startTime },
  });
  if (overlappingAppointment) throw new ApiError(409, "This time overlaps an existing confirmed appointment.");

  const claimedSlot = await Slot.findOneAndUpdate(
    { _id: slotObjectId, isBooked: false },
    { $set: { isBooked: true } },
    { returnDocument: "after" },
  );
  if (!claimedSlot) throw new ApiError(409, "This slot is already booked.");

  try {
    const appointment = await Appointment.create({
      patient: patientId,
      doctor: doctor._id,
      slot: slotObjectId,
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      consultationFee: slot.consultationFee,
      status: "Pending",
    });
    return appointment;
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      await Slot.updateOne({ _id: slotObjectId, isBooked: true }, { $set: { isBooked: false } });
    }
    throw isDuplicateKeyError(error) ? new ApiError(409, "This slot is already booked.") : error;
  }
}

export async function cancelOwnAppointment(patientId: string, appointmentId: string) {
  if (!/^[a-f\d]{24}$/i.test(appointmentId)) throw new ApiError(400, "Appointment ID is invalid.");
  const appointment = await Appointment.findOneAndUpdate(
    { _id: appointmentId, patient: patientId, status: { $in: ["Pending", "Confirmed"] } },
    { $set: { status: "Cancelled" } },
    { returnDocument: "after" },
  );
  if (!appointment) {
    const existing = await Appointment.findOne({ _id: appointmentId, patient: patientId });
    if (!existing) throw new ApiError(404, "Appointment was not found for this patient.");
    throw new ApiError(409, "This appointment can no longer be cancelled.");
  }
  await Slot.updateOne({ _id: appointment.slot, isBooked: true }, { $set: { isBooked: false } });
  return appointment;
}

export async function updateAppointmentStatus(appointmentId: string, status: "Confirmed" | "Cancelled", operatorUserId?: string) {
  if (!/^[a-f\d]{24}$/i.test(appointmentId)) throw new ApiError(400, "Appointment ID is invalid.");
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw new ApiError(404, "Appointment was not found.");

  if (operatorUserId) {
    const doctor = await Doctor.findOne({ _id: appointment.doctor, user: operatorUserId });
    if (!doctor) throw new ApiError(404, "Appointment was not found for this doctor.");
  }
  if (appointment.status === status) return appointment;

  if (status === "Cancelled") {
    if (!["Pending", "Confirmed"].includes(appointment.status)) {
      throw new ApiError(409, "Only pending or confirmed appointments can be cancelled.");
    }
    appointment.status = "Cancelled";
    await appointment.save();
    await Slot.updateOne({ _id: appointment.slot, isBooked: true }, { $set: { isBooked: false } });
    return appointment;
  }

  if (appointment.status !== "Cancelled") throw new ApiError(409, "Only cancelled appointments can be reconfirmed.");
  if (appointment.consultationFee > 0 && !(await Payment.exists({ appointment: appointment._id, status: "Paid" }))) {
    throw new ApiError(409, "Only payment-verified appointments can be confirmed.");
  }

  const claimedSlot = await Slot.findOneAndUpdate(
    { _id: appointment.slot, isBooked: false },
    { $set: { isBooked: true } },
    { returnDocument: "after" },
  );
  if (!claimedSlot) throw new ApiError(409, "The slot is no longer available.");
  appointment.status = "Confirmed";
  try {
    await appointment.save();
    return appointment;
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new ApiError(409, "The slot is already booked.");
    await Slot.updateOne({ _id: appointment.slot, isBooked: true }, { $set: { isBooked: false } });
    throw error;
  }
}
