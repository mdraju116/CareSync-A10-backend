import { ApiError } from "../../utils/ApiError.js";
import { Appointment } from "../appointments/appointment.model.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Review } from "./review.model.js";

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export async function createReview(patientId: string, input: { appointmentId: string; rating: number; comment?: string }) {
  const appointment = await Appointment.findOne({ _id: input.appointmentId, patient: patientId, status: "Completed" });
  if (!appointment) throw new ApiError(404, "Completed appointment was not found for this patient.");
  try {
    return await Review.create({
      appointment: appointment._id,
      patient: patientId,
      doctor: appointment.doctor,
      rating: input.rating,
      ...(input.comment ? { comment: input.comment } : {}),
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new ApiError(409, "A review already exists for this appointment.");
    throw error;
  }
}

export async function listDoctorReviews(doctorId: string) {
  if (!/^[a-f\d]{24}$/i.test(doctorId)) throw new ApiError(400, "Doctor ID is invalid.");
  const doctor = await Doctor.exists({ _id: doctorId, status: "Approved", isVerified: true });
  if (!doctor) throw new ApiError(404, "Verified doctor was not found.");
  const [reviewDocuments, summary] = await Promise.all([
    Review.find({ doctor: doctorId })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("patient", "name avatarUrl"),
    Review.aggregate([
      { $match: { doctor: doctor._id } },
      { $group: { _id: "$doctor", averageRating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } },
      { $project: { _id: 0, averageRating: { $round: ["$averageRating", 2] }, reviewCount: 1 } },
    ]),
  ]);
  const reviews = reviewDocuments.map((review) => {
    const data = review.toObject();
    const patient = data.patient as unknown as { name?: string } | null;
    return {
      ...data,
      patient: patient?.name ? { displayName: patient.name.trim().split(/\s+/)[0] } : null,
    };
  });
  return { reviews, summary: summary[0] ?? { averageRating: 0, reviewCount: 0 } };
}

export async function getDoctorRatingSummaries(doctorIds: unknown[]) {
  if (doctorIds.length === 0) return new Map<string, { averageRating: number; reviewCount: number }>();
  const summaries = await Review.aggregate([
    { $match: { doctor: { $in: doctorIds } } },
    { $group: { _id: "$doctor", averageRating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } },
    { $project: { averageRating: { $round: ["$averageRating", 2] }, reviewCount: 1 } },
  ]);
  return new Map(summaries.map((item) => [String(item._id), { averageRating: item.averageRating, reviewCount: item.reviewCount }]));
}
