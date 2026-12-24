import { z } from "zod";

export const createAppointmentSchema = z.object({
  slotId: z.string().regex(/^[a-f\d]{24}$/i, "Slot ID must be a MongoDB ObjectId."),
});

export const rescheduleAppointmentSchema = z.object({
  slotId: z.string().regex(/^[a-f\d]{24}$/i, "Slot ID must be a MongoDB ObjectId."),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(["Confirmed", "Cancelled"]),
});

export const updateAppointmentProgressSchema = z.object({
  status: z.enum(["In-Progress", "Completed"]),
});

export const updateAttendanceSchema = z.object({
  attendance: z.enum(["Attended", "NoShow"]),
});

const attachmentSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  url: z.string().url().max(2048),
  contentType: z.enum(["application/pdf", "image/jpeg", "image/png"]),
  sizeBytes: z.number().int().min(1).max(25 * 1024 * 1024),
});

export const updateConsultationSchema = z.object({
  consultationNotes: z.string().trim().max(10000).optional(),
  attachments: z.array(attachmentSchema).max(10).optional(),
}).refine((value) => Object.keys(value).length > 0, "At least one field is required.");

export const createPrescriptionSchema = z.object({
  diagnosis: z.string().trim().min(1).max(2000),
  medications: z.array(z.object({
    name: z.string().trim().min(1).max(150),
    dosage: z.string().trim().min(1).max(100),
    frequency: z.string().trim().min(1).max(100),
    duration: z.string().trim().min(1).max(100),
    instructions: z.string().trim().max(500).optional(),
  })).min(1).max(30),
  notes: z.string().trim().max(5000).optional(),
});

export type UpdateConsultationInput = z.infer<typeof updateConsultationSchema>;
export type CreatePrescriptionInput = z.infer<typeof createPrescriptionSchema>;
