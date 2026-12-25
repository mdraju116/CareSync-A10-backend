import { ApiError } from "../../utils/ApiError.js";
import { Appointment } from "../appointments/appointment.model.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Review } from "./review.model.js";
import type { ReviewStatus } from "./review.model.js";

const approvedReviewFilter = { status: { $in: ["Approved", null] } } as const;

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
      status: "Pending",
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
    Review.find({ doctor: doctorId, ...approvedReviewFilter })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("patient", "name avatarUrl"),
    Review.aggregate([
      { $match: { doctor: doctor._id, ...approvedReviewFilter } },
      { $group: { _id: "$doctor", averageRating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } },
      { $project: { _id: 0, averageRating: { $round: ["$averageRating", 2] }, reviewCount: 1 } },
    ]),
  ]);
  const reviews = reviewDocuments.map((review) => {
    const data = review.toObject();
    const patient = data.patient as unknown as { name?: string } | null;
    return {
      ...data,
      patient: patient?.name ? { displayName: patient.name.trim() } : null,
    };
  });
  return { reviews, summary: summary[0] ?? { averageRating: 0, reviewCount: 0 } };
}

export async function getDoctorRatingSummaries(doctorIds: unknown[]) {
  if (doctorIds.length === 0) return new Map<string, { averageRating: number; reviewCount: number }>();
  const summaries = await Review.aggregate([
    { $match: { doctor: { $in: doctorIds }, ...approvedReviewFilter } },
    { $group: { _id: "$doctor", averageRating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } },
    { $project: { averageRating: { $round: ["$averageRating", 2] }, reviewCount: 1 } },
  ]);
  return new Map(summaries.map((item) => [String(item._id), { averageRating: item.averageRating, reviewCount: item.reviewCount }]));
}

export async function listPublicReviews(page: number, limit: number) {
  const [documents, total, completedConsultations, ratingSummary] = await Promise.all([
    Review.find(approvedReviewFilter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("patient", "name")
      .populate({ path: "doctor", select: "specialty user", populate: { path: "user", select: "name" } }),
    Review.countDocuments(approvedReviewFilter),
    Appointment.countDocuments({ status: "Completed" }),
    Review.aggregate([
      { $match: approvedReviewFilter },
      {
        $group: {
          _id: null,
          reviewCount: { $sum: 1 },
          positiveReviewCount: { $sum: { $cond: [{ $gte: ["$rating", 4] }, 1, 0] } },
        },
      },
      {
        $project: {
          _id: 0,
          satisfactionRate: {
            $round: [{ $multiply: [{ $divide: ["$positiveReviewCount", "$reviewCount"] }, 100] }, 1],
          },
        },
      },
    ]),
  ]);

  const reviews = documents.map((document) => {
    const data = document.toObject();
    const patient = data.patient as unknown as { name?: string } | null;
    const doctor = data.doctor as unknown as { specialty?: string; user?: { name?: string } | null } | null;
    return {
      _id: String(data._id),
      rating: data.rating,
      ...(data.comment ? { comment: data.comment } : {}),
      createdAt: data.createdAt,
      patient: patient?.name ? { displayName: patient.name.trim() } : null,
      doctor: doctor ? { displayName: doctor.user?.name ?? "CareSync specialist", specialty: doctor.specialty ?? "Specialist" } : null,
    };
  });

  return {
    reviews,
    summary: {
      completedConsultations,
      satisfactionRate: ratingSummary[0]?.satisfactionRate ?? 0,
      reviewCount: total,
    },
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNextPage: page * limit < total, hasPreviousPage: page > 1 },
  };
}
export async function listMyReviews(patientId: string) {
  const reviews = await Review.find({ patient: patientId }).select("appointment").lean();
  return reviews.map((review) => ({ appointment: String(review.appointment) }));
}
export async function listPendingReviewRequests(page: number, limit: number) {
  const [documents, total] = await Promise.all([
    Review.find({ status: "Pending" })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("patient", "name email")
      .populate({ path: "doctor", select: "specialty user", populate: { path: "user", select: "name" } })
      .populate("appointment", "date startTime endTime"),
    Review.countDocuments({ status: "Pending" }),
  ]);

  const reviews = documents.map((document) => {
    const data = document.toObject();
    const patient = data.patient as unknown as { name?: string; email?: string } | null;
    const doctor = data.doctor as unknown as { specialty?: string; user?: { name?: string } | null } | null;
    const appointment = data.appointment as unknown as { date?: string; startTime?: string; endTime?: string } | null;
    return {
      _id: String(data._id),
      rating: data.rating,
      ...(data.comment ? { comment: data.comment } : {}),
      createdAt: data.createdAt,
      patient: patient ? { name: patient.name ?? "Patient", email: patient.email ?? "" } : null,
      doctor: doctor ? { name: doctor.user?.name ?? "CareSync specialist", specialty: doctor.specialty ?? "Specialist" } : null,
      appointment: appointment ? { date: appointment.date, startTime: appointment.startTime, endTime: appointment.endTime } : null,
    };
  });

  return { reviews, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function updateReviewStatus(reviewId: string, status: ReviewStatus) {
  if (!/^[a-f\d]{24}$/i.test(reviewId)) throw new ApiError(400, "Review ID is invalid.");
  const review = await Review.findByIdAndUpdate(reviewId, { status }, { returnDocument: "after", runValidators: true });
  if (!review) throw new ApiError(404, "Review was not found.");
  return review;
}