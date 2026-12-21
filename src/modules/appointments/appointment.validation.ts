import { z } from "zod";

export const createAppointmentSchema = z.object({
  slotId: z.string().regex(/^[a-f\d]{24}$/i, "Slot ID must be a MongoDB ObjectId."),
});

export const updateAppointmentStatusSchema = z.object({
  status: z.enum(["Confirmed", "Cancelled"]),
});
