import { z } from "zod";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD.").refine((value) => {
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}, "Date must be a real calendar date.");

const timeSchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, "Time must use 24-hour HH:mm format.");

const slotFields = {
  date: dateSchema,
  startTime: timeSchema,
  endTime: timeSchema,
  consultationFee: z.number().finite().min(0),
  mode: z.enum(["In-Person", "Online"]),
};

function validateTimeRange(value: { startTime?: string; endTime?: string }, context: z.RefinementCtx): void {
  if (value.startTime && value.endTime && value.startTime >= value.endTime) {
    context.addIssue({ code: "custom", path: ["endTime"], message: "End time must be later than start time." });
  }
}

export const createSlotSchema = z.object(slotFields).superRefine(validateTimeRange);

export const updateSlotSchema = z.object({
  date: slotFields.date.optional(),
  startTime: slotFields.startTime.optional(),
  endTime: slotFields.endTime.optional(),
  consultationFee: slotFields.consultationFee.optional(),
  mode: slotFields.mode.optional(),
}).refine((value) => Object.keys(value).length > 0, "At least one field is required.").superRefine(validateTimeRange);

export const slotListQuerySchema = z.object({
  doctorId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
  date: dateSchema.optional(),
  fromDate: dateSchema.optional(),
  toDate: dateSchema.optional(),
}).superRefine((query, context) => {
  if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
    context.addIssue({ code: "custom", path: ["fromDate"], message: "fromDate cannot be later than toDate." });
  }
  if (query.date && (query.fromDate || query.toDate)) {
    context.addIssue({ code: "custom", path: ["date"], message: "Use date or a fromDate/toDate range, not both." });
  }
});

export type CreateSlotInput = z.infer<typeof createSlotSchema>;
export type UpdateSlotInput = z.infer<typeof updateSlotSchema>;
export type SlotListQuery = z.infer<typeof slotListQuerySchema>;
