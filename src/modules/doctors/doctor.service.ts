import { ApiError } from "../../utils/ApiError.js";
import { Types, type PipelineStage } from "mongoose";
import { Department } from "../departments/department.model.js";
import { Doctor, type DoctorStatus } from "./doctor.model.js";
import { getDoctorRatingSummaries } from "../reviews/review.service.js";
import type { DoctorSearchInput } from "./doctor.validation.js";

interface DoctorProfileInput {
  specialty?: string;
  qualifications?: string[];
  registrationNumber?: string;
  consultationFee?: number;
  location?: { city: string; address: string };
  departmentId?: string;
  clinicName?: string;
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

async function resolveDepartment(departmentId?: string) {
  if (!departmentId) return undefined;
  const department = await Department.findOne({ _id: departmentId, isActive: true });
  if (!department) throw new ApiError(404, "Active department was not found.");
  return department._id;
}

export async function searchPublicDoctors(query: DoctorSearchInput) {
  const match: Record<string, unknown> = { status: "Approved" };
  if (query.departmentId) match.department = new Types.ObjectId(query.departmentId);
  if (query.minFee !== undefined || query.maxFee !== undefined) {
    match.consultationFee = {
      ...(query.minFee !== undefined ? { $gte: query.minFee } : {}),
      ...(query.maxFee !== undefined ? { $lte: query.maxFee } : {}),
    };
  }
  if (query.location) {
    const locationRegex = new RegExp(escapeRegex(query.location), "i");
    match.$or = [{ "location.city": locationRegex }, { "location.address": locationRegex }];
  }

  const pipeline: PipelineStage[] = [
    { $match: match as PipelineStage.Match["$match"] },
    {
      $lookup: {
        from: "users",
        localField: "user",
        foreignField: "_id",
        as: "profile",
      },
    },
    { $unwind: "$profile" },
    { $match: { "profile.isActive": true } },
  ];
  if (query.q) {
    const searchRegex = new RegExp(escapeRegex(query.q), "i");
    pipeline.push({ $match: { $or: [{ specialty: searchRegex }, { "profile.name": searchRegex }] } });
  }

  const sortField = query.sortBy === "fee" ? "consultationFee" : query.sortBy === "name" ? "profile.name" : "createdAt";
  const skip = (query.page - 1) * query.limit;
  pipeline.push({
    $facet: {
      doctors: [
        { $sort: { [sortField]: query.sortOrder === "asc" ? 1 : -1, _id: 1 } },
        { $skip: skip },
        { $limit: query.limit },
        { $project: { profile: 0 } },
      ],
      totals: [{ $count: "count" }],
    },
  });

  const [result] = await Doctor.aggregate(pipeline);
  const total = result?.totals[0]?.count ?? 0;
  const populatedDoctors = await Doctor.populate(result?.doctors ?? [], [
    { path: "user", select: "name avatarUrl" },
    { path: "department", select: "name slug" },
  ]);
  const doctors = populatedDoctors as unknown as Array<Record<string, unknown> & { _id: Types.ObjectId }>;
  const ratings = await getDoctorRatingSummaries(doctors.map((doctor) => doctor._id));
  return {
    doctors: doctors.map((doctor) => ({
      ...doctor,
      rating: ratings.get(String(doctor._id)) ?? { averageRating: 0, reviewCount: 0 },
    })),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
      hasNextPage: query.page * query.limit < total,
      hasPreviousPage: query.page > 1,
    },
  };
}

export async function getPublicDoctor(doctorId: string) {
  if (!/^[a-f\d]{24}$/i.test(doctorId)) throw new ApiError(400, "Doctor ID is invalid.");
  const doctor = await Doctor.findOne({ _id: doctorId, status: "Approved" })
    .populate({ path: "user", select: "name avatarUrl", match: { isActive: true } })
    .populate("department", "name slug description");
  if (!doctor?.user) throw new ApiError(404, "Approved doctor was not found.");
  const ratings = await getDoctorRatingSummaries([doctor._id]);
  return { ...doctor.toObject(), rating: ratings.get(String(doctor._id)) ?? { averageRating: 0, reviewCount: 0 } };
}

export async function listDoctorApplications(status: DoctorStatus = "Pending") {
  return Doctor.find({ status })
    .sort({ createdAt: -1 })
    .populate("user", "name email phone")
    .populate("department", "name slug");
}
export async function getOwnDoctorApproval(userId: string) {
  const doctor = await Doctor.findOne({ user: userId }).select("status isVerified consultationFee").lean();
  if (!doctor) throw new ApiError(404, "Doctor profile was not found.");
  return { doctorId: String(doctor._id), status: doctor.status, isVerified: doctor.isVerified, consultationFee: doctor.consultationFee };
}

export async function createDoctorProfile(userId: string, input: Required<Pick<DoctorProfileInput, "specialty" | "qualifications" | "registrationNumber" | "consultationFee" | "location">> & DoctorProfileInput) {
  const existing = await Doctor.findOne({ user: userId });
  if (existing) throw new ApiError(409, "A doctor profile already exists for this account.");
  const department = await resolveDepartment(input.departmentId);
  try {
    const doctor = await Doctor.create({
      user: userId,
      specialty: input.specialty,
      qualifications: input.qualifications,
      registrationNumber: input.registrationNumber,
      consultationFee: input.consultationFee,
      location: input.location,
      ...(department ? { department } : {}),
      ...(input.clinicName ? { clinicName: input.clinicName } : {}),
    });
    return doctor.populate([{ path: "user", select: "name email phone avatarUrl" }, { path: "department", select: "name slug" }]);
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new ApiError(409, "This doctor registration number is already in use.");
    throw error;
  }
}

export async function updateOwnDoctorProfile(userId: string, input: DoctorProfileInput) {
  const update: Record<string, unknown> = { ...input };
  delete update.departmentId;
  if (input.departmentId !== undefined) update.department = await resolveDepartment(input.departmentId);
  try {
    const doctor = await Doctor.findOneAndUpdate({ user: userId }, update, { returnDocument: "after", runValidators: true })
      .populate("user", "name email phone avatarUrl")
      .populate("department", "name slug");
    if (!doctor) throw new ApiError(404, "Doctor profile was not found.");
    return doctor;
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new ApiError(409, "This doctor registration number is already in use.");
    throw error;
  }
}

export async function updateDoctorStatus(doctorId: string, status: "Approved" | "Rejected" | "Suspended") {
  if (!/^[a-f\d]{24}$/i.test(doctorId)) throw new ApiError(400, "Doctor ID is invalid.");
  const doctor = await Doctor.findByIdAndUpdate(doctorId, { status, isVerified: status === "Approved" }, { returnDocument: "after", runValidators: true })
    .populate("user", "name email phone")
    .populate("department", "name slug");
  if (!doctor) throw new ApiError(404, "Doctor profile was not found.");
  return doctor;
}

export async function updateDoctorVerification(doctorId: string, isVerified: boolean) {
  if (!/^[a-f\d]{24}$/i.test(doctorId)) throw new ApiError(400, "Doctor ID is invalid.");
  const doctor = await Doctor.findByIdAndUpdate(doctorId, { isVerified }, { returnDocument: "after", runValidators: true })
    .populate("user", "name email phone")
    .populate("department", "name slug");
  if (!doctor) throw new ApiError(404, "Doctor profile was not found.");
  return doctor;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
