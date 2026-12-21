import { z } from "zod";

const doctorFields = {
  specialty: z.string().trim().min(2).max(100),
  qualifications: z.array(z.string().trim().min(1).max(150)).min(1).max(20),
  registrationNumber: z.string().trim().min(1).max(100),
  consultationFee: z.number().finite().min(0),
  location: z.object({
    city: z.string().trim().min(1).max(100),
    address: z.string().trim().min(1).max(300),
  }),
  departmentId: z.string().regex(/^[a-f\d]{24}$/i, "Department ID must be a MongoDB ObjectId.").optional(),
  clinicName: z.string().trim().max(150).optional(),
};

export const createDoctorProfileSchema = z.object(doctorFields);

export const updateDoctorProfileSchema = z.object({
  specialty: doctorFields.specialty.optional(),
  qualifications: doctorFields.qualifications.optional(),
  registrationNumber: doctorFields.registrationNumber.optional(),
  consultationFee: doctorFields.consultationFee.optional(),
  location: doctorFields.location.optional(),
  departmentId: doctorFields.departmentId,
  clinicName: doctorFields.clinicName,
}).refine((value) => Object.keys(value).length > 0, "At least one field is required.");

export const updateDoctorStatusSchema = z.object({
  status: z.enum(["Approved", "Rejected", "Suspended"]),
});

export const updateDoctorVerificationSchema = z.object({
  isVerified: z.boolean(),
});

export const doctorSearchSchema = z.object({
  q: z.string().trim().min(1).max(100).optional(),
  departmentId: z.string().regex(/^[a-f\d]{24}$/i, "Department ID must be a MongoDB ObjectId.").optional(),
  minFee: z.coerce.number().finite().min(0).optional(),
  maxFee: z.coerce.number().finite().min(0).optional(),
  location: z.string().trim().min(1).max(100).optional(),
  sortBy: z.enum(["fee", "name", "createdAt"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
}).superRefine((query, context) => {
  if (query.minFee !== undefined && query.maxFee !== undefined && query.minFee > query.maxFee) {
    context.addIssue({ code: "custom", path: ["minFee"], message: "Minimum fee cannot exceed maximum fee." });
  }
});

export type DoctorSearchInput = z.infer<typeof doctorSearchSchema>;
