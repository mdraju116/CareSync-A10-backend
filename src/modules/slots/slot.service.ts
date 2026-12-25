import { Types } from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Appointment } from "../appointments/appointment.model.js";
import { Slot } from "./slot.model.js";
import type { CreateSlotInput, SlotListQuery, UpdateSlotInput } from "./slot.validation.js";

async function getDoctorForOperator(userId: string) {
  const doctor = await Doctor.findOne({ user: userId });
  if (!doctor) throw new ApiError(404, "Doctor profile was not found for this account.");
  return doctor;
}

async function assertNoOverlap(
  doctorId: Types.ObjectId,
  date: string,
  startTime: string,
  endTime: string,
  excludeSlotId?: Types.ObjectId,
): Promise<void> {
  if (startTime >= endTime) throw new ApiError(400, "End time must be later than start time.");
  const overlap = await Slot.exists({
    doctor: doctorId,
    date,
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
    ...(excludeSlotId ? { _id: { $ne: excludeSlotId } } : {}),
  });
  if (overlap) throw new ApiError(409, "This slot overlaps another slot for the doctor.");
}

export async function listPublicSlots(query: SlotListQuery) {
  const approvedDoctors = await Doctor.find({ status: "Approved", isVerified: true }).distinct("_id");
  const filter: Record<string, unknown> = { doctor: { $in: approvedDoctors }, isBooked: false };
  if (query.doctorId) {
    filter.doctor = { $in: approvedDoctors, $eq: new Types.ObjectId(query.doctorId) };
  }
  if (query.date) filter.date = query.date;
  else if (query.fromDate || query.toDate) {
    filter.date = {
      ...(query.fromDate ? { $gte: query.fromDate } : {}),
      ...(query.toDate ? { $lte: query.toDate } : {}),
    };
  }
  return Slot.find(filter).sort({ date: 1, startTime: 1 }).populate("doctor", "specialty clinicName");
}

export async function listOwnSlots(userId: string) {
  const doctor = await getDoctorForOperator(userId);
  const slots = await Slot.find({ doctor: doctor._id }).sort({ date: 1, startTime: 1 }).populate("doctor", "specialty clinicName");
  if (!slots.length) return slots;
  const appointments = await Appointment.find({
    doctor: doctor._id,
    slot: { $in: slots.map((slot) => slot._id) },
    status: { $in: ["Pending", "Confirmed", "In-Progress", "Completed"] },
  }).select("slot status");
  const appointmentStatusBySlot = new Map(appointments.map((appointment) => [appointment.slot.toString(), appointment.status]));
  return slots.map((slot) => ({
    ...slot.toObject(),
    ...(appointmentStatusBySlot.has(slot._id.toString()) ? { appointmentStatus: appointmentStatusBySlot.get(slot._id.toString()) } : {}),
  }));
}

export async function createOwnSlot(userId: string, input: CreateSlotInput) {
  const doctor = await getDoctorForOperator(userId);
  await assertNoOverlap(doctor._id, input.date, input.startTime, input.endTime);
  const slot = await Slot.create({ ...input, doctor: doctor._id });
  return slot.populate("doctor", "specialty clinicName");
}

export async function updateOwnSlot(userId: string, slotId: string, input: UpdateSlotInput) {
  if (!/^[a-f\d]{24}$/i.test(slotId)) throw new ApiError(400, "Slot ID is invalid.");
  const doctor = await getDoctorForOperator(userId);
  const slot = await Slot.findOne({ _id: slotId, doctor: doctor._id });
  if (!slot) throw new ApiError(404, "Slot was not found for this doctor.");
  if (slot.isBooked) throw new ApiError(409, "A booked slot cannot be changed.");

  const nextDate = input.date ?? slot.date;
  const nextStartTime = input.startTime ?? slot.startTime;
  const nextEndTime = input.endTime ?? slot.endTime;
  await assertNoOverlap(doctor._id, nextDate, nextStartTime, nextEndTime, slot._id);
  const updated = await Slot.findOneAndUpdate(
    { _id: slot._id, doctor: doctor._id, isBooked: false },
    { $set: input },
    { returnDocument: "after", runValidators: true },
  );
  if (!updated) throw new ApiError(409, "A booked slot cannot be changed.");
  return updated.populate("doctor", "specialty clinicName");
}

export async function deleteOwnSlot(userId: string, slotId: string) {
  if (!/^[a-f\d]{24}$/i.test(slotId)) throw new ApiError(400, "Slot ID is invalid.");
  const doctor = await getDoctorForOperator(userId);
  const slot = await Slot.findOneAndDelete({ _id: slotId, doctor: doctor._id, isBooked: false });
  if (!slot) {
    if (await Slot.exists({ _id: slotId, doctor: doctor._id })) throw new ApiError(409, "A booked slot cannot be deleted.");
    throw new ApiError(404, "Slot was not found for this doctor.");
  }
  return slot;
}
