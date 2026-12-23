import { z } from "zod";

const doctorRegistrationSchema = z.object({
  specialty: z.string().trim().min(2).max(100),
  departmentId: z.string().regex(/^[a-f\d]{24}$/i, "Department ID must be a MongoDB ObjectId."),
  qualifications: z.array(z.string().trim().min(1).max(150)).min(1).max(20),
  registrationNumber: z.string().trim().min(1).max(100),
  consultationFee: z.number().finite().min(0),
  location: z.object({
    city: z.string().trim().min(1).max(100),
    address: z.string().trim().min(1).max(300),
  }),
  clinicName: z.string().trim().max(150).optional(),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().max(254).pipe(z.email()).transform((email) => email.toLowerCase()),
  password: z.string().min(6).max(128).regex(/[A-Z]/, "Password must contain an uppercase letter.").regex(/[a-z]/, "Password must contain a lowercase letter."),
  role: z.enum(["User", "Operator"]).default("User"),
  phone: z.string().trim().max(30).optional(),
  doctor: doctorRegistrationSchema.optional(),
}).superRefine((value, context) => {
  if (value.role === "Operator" && !value.doctor) {
    context.addIssue({ code: "custom", path: ["doctor"], message: "Doctor profile details are required for Operator registration." });
  }
  if (value.role === "User" && value.doctor) {
    context.addIssue({ code: "custom", path: ["doctor"], message: "Doctor profile details can only be used for Operator registration." });
  }
});

export const loginSchema = z.object({
  email: z.string().trim().max(254).pipe(z.email()).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const googleLoginSchema = z.object({
  idToken: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
