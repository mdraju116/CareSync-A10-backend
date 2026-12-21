import { ApiError } from "../../utils/ApiError.js";
import { Department } from "../departments/department.model.js";
import { Doctor, type DoctorStatus } from "./doctor.model.js";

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

export async function listPublicDoctors() {
  const doctors = await Doctor.find({ status: "Approved", isVerified: true })
    .sort({ createdAt: -1 })
    .populate({ path: "user", select: "name avatarUrl", match: { isActive: true } })
    .populate("department", "name slug");
  return doctors.filter((doctor) => doctor.user !== null);
}

export async function getPublicDoctor(doctorId: string) {
  if (!/^[a-f\d]{24}$/i.test(doctorId)) throw new ApiError(400, "Doctor ID is invalid.");
  const doctor = await Doctor.findOne({ _id: doctorId, status: "Approved", isVerified: true })
    .populate({ path: "user", select: "name avatarUrl", match: { isActive: true } })
    .populate("department", "name slug");
  if (!doctor?.user) throw new ApiError(404, "Verified doctor was not found.");
  return doctor;
}

export async function listDoctorApplications(status: DoctorStatus = "Pending") {
  return Doctor.find({ status })
    .sort({ createdAt: -1 })
    .populate("user", "name email phone")
    .populate("department", "name slug");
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
    const doctor = await Doctor.findOneAndUpdate({ user: userId }, update, { new: true, runValidators: true })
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
  const doctor = await Doctor.findByIdAndUpdate(doctorId, { status }, { new: true, runValidators: true })
    .populate("user", "name email phone")
    .populate("department", "name slug");
  if (!doctor) throw new ApiError(404, "Doctor profile was not found.");
  return doctor;
}

export async function updateDoctorVerification(doctorId: string, isVerified: boolean) {
  if (!/^[a-f\d]{24}$/i.test(doctorId)) throw new ApiError(400, "Doctor ID is invalid.");
  const doctor = await Doctor.findByIdAndUpdate(doctorId, { isVerified }, { new: true, runValidators: true })
    .populate("user", "name email phone")
    .populate("department", "name slug");
  if (!doctor) throw new ApiError(404, "Doctor profile was not found.");
  return doctor;
}
