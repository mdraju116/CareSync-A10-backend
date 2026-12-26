import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { Appointment, type AppointmentStatus } from "../appointments/appointment.model.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Payment } from "../payments/payment.model.js";
import { User } from "../users/user.model.js";
import { Review } from "../reviews/review.model.js";

function monthlyAppointmentsPipeline(match: Record<string, unknown>) {
  return [
    { $match: match },
    { $group: { _id: { $substrBytes: ["$date", 0, 7] }, appointments: { $sum: 1 } } },
    { $project: { _id: 0, month: "$_id", appointments: 1 } },
    { $sort: { month: 1 as const } },
  ];
}

function reportableOperatorAppointmentsPipeline(doctorId: mongoose.Types.ObjectId): mongoose.PipelineStage[] {
  return [
    { $match: { doctor: doctorId } },
    { $lookup: { from: Payment.collection.name, localField: "_id", foreignField: "appointment", as: "payments" } },
    {
      $match: {
        $or: [
          { status: { $in: ["Confirmed", "In-Progress", "Completed"] } },
          { status: "Cancelled", "payments.status": "Paid" },
        ],
      },
    },
  ];
}

async function paidRevenueForDoctor(doctorId: mongoose.Types.ObjectId) {
  const [result] = await Payment.aggregate([
    { $match: { status: "Paid" } },
    { $lookup: { from: "appointments", localField: "appointment", foreignField: "_id", as: "appointment" } },
    { $unwind: "$appointment" },
    { $match: { "appointment.doctor": doctorId } },
    { $group: { _id: null, totalRevenue: { $sum: "$amount" }, paidAppointments: { $sum: 1 } } },
    { $project: { _id: 0, totalRevenue: 1, paidAppointments: 1 } },
  ]);
  return result ?? { totalRevenue: 0, paidAppointments: 0 };
}

async function averageRatingForDoctor(doctorId: mongoose.Types.ObjectId) {
  const [result] = await Review.aggregate([
    { $match: { doctor: doctorId } },
    { $group: { _id: "$doctor", averageRating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } },
    { $project: { _id: 0, averageRating: { $round: ["$averageRating", 2] }, reviewCount: 1 } },
  ]);
  return result ?? { averageRating: 0, reviewCount: 0 };
}

async function appointmentCountsByModeForDoctor(doctorId: mongoose.Types.ObjectId) {
  const rows = await Appointment.aggregate<{ status: string; mode: string; count: number }>([
    { $match: { doctor: doctorId } },
    { $lookup: { from: "slots", localField: "slot", foreignField: "_id", as: "slot" } },
    { $unwind: "$slot" },
    { $group: { _id: { status: "$status", mode: "$slot.mode" }, count: { $sum: 1 } } },
    { $project: { _id: 0, status: "$_id.status", mode: "$_id.mode", count: 1 } },
  ]);
  const counts = {
    upcoming: { online: 0, inPerson: 0 },
    completed: { online: 0, inPerson: 0 },
  };
  for (const row of rows) {
    const bucket = ["Confirmed", "In-Progress"].includes(row.status)
      ? counts.upcoming
      : row.status === "Completed" ? counts.completed : null;
    if (!bucket) continue;
    if (row.mode === "Online") bucket.online = row.count;
    if (row.mode === "In-Person") bucket.inPerson = row.count;
  }
  return counts;
}

export async function getOperatorAnalytics(userId: string) {  const doctor = await Doctor.findOne({ user: userId }).select("_id specialty");
  if (!doctor) throw new ApiError(404, "Doctor profile was not found for this operator.");
  const doctorId = doctor._id;
  const [appointments, monthlyAppointments, revenue, rating, appointmentCountsByMode] = await Promise.all([
    Appointment.aggregate([
      ...reportableOperatorAppointmentsPipeline(doctorId),
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]),
    Appointment.aggregate([
      ...reportableOperatorAppointmentsPipeline(doctorId),
      ...monthlyAppointmentsPipeline({}),
    ]),
    paidRevenueForDoctor(doctorId),
    averageRatingForDoctor(doctorId),
    appointmentCountsByModeForDoctor(doctorId),
  ]);
  const appointmentCounts = appointments.reduce<Record<string, number>>((counts, item) => {
    counts[item.status] = item.count;
    return counts;
  }, {});
  return {
    doctorId,
    specialty: doctor.specialty,
    totalAppointments: appointments.reduce((total, item) => total + item.count, 0),
    appointmentCounts,
    appointmentCountsByMode,
    monthlyAppointments,
    totalRevenue: revenue.totalRevenue,
    paidAppointments: revenue.paidAppointments,
    averageRating: rating.averageRating,
    reviewCount: rating.reviewCount,
  };
}

async function paidAppointmentsByDoctor() {
  const [paidCounts, doctors] = await Promise.all([
    Payment.aggregate<{ _id: mongoose.Types.ObjectId; paidAppointments: number }>([
      { $match: { status: "Paid" } },
      { $lookup: { from: Appointment.collection.name, localField: "appointment", foreignField: "_id", as: "appointment" } },
      { $unwind: "$appointment" },
      { $group: { _id: "$appointment.doctor", paidAppointments: { $sum: 1 } } },
    ]),
    Doctor.find({})
      .select("user specialty registrationNumber status")
      .populate<{ user: { name: string } | null }>("user", "name")
      .lean(),
  ]);
  const countByDoctor = new Map(paidCounts.map((item) => [String(item._id), item.paidAppointments]));
  return doctors
    .map((doctor) => ({
      doctorId: String(doctor._id),
      name: doctor.user?.name ?? "Doctor",
      specialty: doctor.specialty,
      registrationNumber: doctor.registrationNumber,
      status: doctor.status,
      paidAppointments: countByDoctor.get(String(doctor._id)) ?? 0,
    }))
    .sort((a, b) => b.paidAppointments - a.paidAppointments || a.name.localeCompare(b.name));
}
export async function getAdminAnalytics() {
  const activeStatuses: AppointmentStatus[] = ["Pending", "Confirmed", "In-Progress"];
  const [totalUsers, totalDoctors, totalAppointments, activeAppointments, completedAppointments, cancelledAppointments, monthlyAppointments, revenue, topSpecialties, doctorPaidAppointments] = await Promise.all([
    User.countDocuments({ isActive: true }),
    Doctor.countDocuments({ status: "Approved" }),
    Appointment.countDocuments({}),
    Appointment.countDocuments({ status: { $in: activeStatuses } }),
    Appointment.countDocuments({ status: "Completed" }),
    Appointment.countDocuments({ status: "Cancelled" }),
    Appointment.aggregate(monthlyAppointmentsPipeline({})),
    Payment.aggregate([
      { $match: { status: "Paid" } },
      { $group: { _id: null, totalRevenue: { $sum: "$amount" }, paidAppointments: { $sum: 1 } } },
      { $project: { _id: 0, totalRevenue: 1, paidAppointments: 1 } },
    ]),
    Appointment.aggregate([
      { $match: { status: { $in: activeStatuses } } },
      { $lookup: { from: "doctors", localField: "doctor", foreignField: "_id", as: "doctor" } },
      { $unwind: "$doctor" },
      { $group: { _id: "$doctor.specialty", appointments: { $sum: 1 } } },
      { $project: { _id: 0, specialty: "$_id", appointments: 1 } },
      { $sort: { appointments: -1 as const } },
      { $limit: 5 },
    ]),
    paidAppointmentsByDoctor(),
  ]);
  const revenueSummary = revenue[0] ?? { totalRevenue: 0, paidAppointments: 0 };
  return {
    totalUsers,
    totalApprovedDoctors: totalDoctors,
    totalAppointments,
    activeAppointments,
    completedAppointments,
    cancelledAppointments,
    monthlyAppointments,
    totalRevenue: revenueSummary.totalRevenue,
    paidAppointments: revenueSummary.paidAppointments,
    topSpecialties,
    paidAppointmentsByDoctor: doctorPaidAppointments,
  };
}
