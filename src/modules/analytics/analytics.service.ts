import mongoose from "mongoose";
import { ApiError } from "../../utils/ApiError.js";
import { Appointment, type AppointmentStatus } from "../appointments/appointment.model.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Payment } from "../payments/payment.model.js";
import { User } from "../users/user.model.js";

function monthlyAppointmentsPipeline(match: Record<string, unknown>) {
  return [
    { $match: match },
    { $group: { _id: { $substrBytes: ["$date", 0, 7] }, appointments: { $sum: 1 } } },
    { $project: { _id: 0, month: "$_id", appointments: 1 } },
    { $sort: { month: 1 as const } },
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
  // The reviews collection is introduced in the next milestone; an empty collection yields zero reviews.
  const [result] = await mongoose.connection.collection("reviews").aggregate<{
    averageRating: number;
    reviewCount: number;
  }>([
    { $match: { doctor: doctorId } },
    { $group: { _id: "$doctor", averageRating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } },
    { $project: { _id: 0, averageRating: { $round: ["$averageRating", 2] }, reviewCount: 1 } },
  ]).toArray();
  return result ?? { averageRating: 0, reviewCount: 0 };
}

export async function getOperatorAnalytics(userId: string) {
  const doctor = await Doctor.findOne({ user: userId }).select("_id specialty");
  if (!doctor) throw new ApiError(404, "Doctor profile was not found for this operator.");
  const doctorId = doctor._id;
  const appointmentMatch = { doctor: doctorId };
  const [appointments, monthlyAppointments, revenue, rating] = await Promise.all([
    Appointment.aggregate([
      { $match: appointmentMatch },
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $project: { _id: 0, status: "$_id", count: 1 } },
    ]),
    Appointment.aggregate(monthlyAppointmentsPipeline(appointmentMatch)),
    paidRevenueForDoctor(doctorId),
    averageRatingForDoctor(doctorId),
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
    monthlyAppointments,
    totalRevenue: revenue.totalRevenue,
    paidAppointments: revenue.paidAppointments,
    averageRating: rating.averageRating,
    reviewCount: rating.reviewCount,
  };
}

export async function getAdminAnalytics() {
  const activeStatuses: AppointmentStatus[] = ["Pending", "Confirmed", "In-Progress"];
  const [totalUsers, totalDoctors, activeAppointments, monthlyAppointments, revenue, topSpecialties] = await Promise.all([
    User.countDocuments({ isActive: true }),
    Doctor.countDocuments({ status: "Approved", isVerified: true }),
    Appointment.countDocuments({ status: { $in: activeStatuses } }),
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
  ]);
  const revenueSummary = revenue[0] ?? { totalRevenue: 0, paidAppointments: 0 };
  return {
    totalUsers,
    totalVerifiedDoctors: totalDoctors,
    activeAppointments,
    monthlyAppointments,
    totalRevenue: revenueSummary.totalRevenue,
    paidAppointments: revenueSummary.paidAppointments,
    topSpecialties,
  };
}
