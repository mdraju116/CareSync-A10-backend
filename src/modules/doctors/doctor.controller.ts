import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import type { DoctorStatus } from "./doctor.model.js";
import {
  createDoctorProfileSchema,
  doctorSearchSchema,
  updateDoctorProfileSchema,
  updateDoctorStatusSchema,
  updateDoctorVerificationSchema,
} from "./doctor.validation.js";
import {
  createDoctorProfile,
  getOwnDoctorApproval,
  getPublicDoctor,
  listDoctorApplications,
  searchPublicDoctors,
  updateDoctorStatus,
  updateDoctorVerification,
  updateOwnDoctorProfile,
} from "./doctor.service.js";

const applicationStatuses = ["Pending", "Approved", "Rejected", "Suspended"] as const;

export async function listPublicDoctorsController(request: Request, response: Response): Promise<void> {
  const parsed = doctorSearchSchema.safeParse(request.query);
  if (!parsed.success) throw new ApiError(400, "Doctor search query is invalid.", parsed.error.issues);
  const result = await searchPublicDoctors(parsed.data);
  response.status(200).json(createApiResponse("Doctors loaded.", result));
}

export async function getPublicDoctorController(request: Request, response: Response): Promise<void> {
  const doctor = await getPublicDoctor(String(request.params.doctorId));
  response.status(200).json(createApiResponse("Doctor loaded.", doctor));
}
export async function getOwnDoctorApprovalController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const approval = await getOwnDoctorApproval(request.authUser.id);
  response.status(200).json(createApiResponse("Doctor approval status loaded.", approval));
}

export async function listDoctorApplicationsController(request: Request, response: Response): Promise<void> {
  const status = request.query.status ?? "Pending";
  if (typeof status !== "string" || !applicationStatuses.includes(status as (typeof applicationStatuses)[number])) {
    throw new ApiError(400, "Application status is invalid.");
  }
  const doctors = await listDoctorApplications(status as DoctorStatus);
  response.status(200).json(createApiResponse("Doctor applications loaded.", doctors));
}

export async function createDoctorProfileController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = createDoctorProfileSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Doctor profile details are invalid.", parsed.error.issues);
  const doctor = await createDoctorProfile(request.authUser.id, parsed.data);
  response.status(201).json(createApiResponse("Doctor profile created and submitted for review.", doctor));
}

export async function updateOwnDoctorProfileController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = updateDoctorProfileSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Doctor profile details are invalid.", parsed.error.issues);
  const doctor = await updateOwnDoctorProfile(request.authUser.id, parsed.data);
  response.status(200).json(createApiResponse("Doctor profile updated.", doctor));
}

export async function updateDoctorStatusController(request: Request, response: Response): Promise<void> {
  const parsed = updateDoctorStatusSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Doctor status is invalid.", parsed.error.issues);
  const doctor = await updateDoctorStatus(String(request.params.doctorId), parsed.data.status);
  response.status(200).json(createApiResponse("Doctor status updated.", doctor));
}

export async function updateDoctorVerificationController(request: Request, response: Response): Promise<void> {
  const parsed = updateDoctorVerificationSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Doctor verification value is invalid.", parsed.error.issues);
  const doctor = await updateDoctorVerification(String(request.params.doctorId), parsed.data.isVerified);
  response.status(200).json(createApiResponse("Doctor verification updated.", doctor));
}
