import { z } from "zod";

export const createReviewSchema = z.object({
  appointmentId: z.string().regex(/^[a-f\d]{24}$/i),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
});

export const updateReviewStatusSchema = z.object({
  status: z.enum(["Approved", "Rejected"]),
});