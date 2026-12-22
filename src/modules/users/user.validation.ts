import { z } from "zod";

export const updateOwnProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one profile field is required.");

export const uploadAvatarSchema = z.object({
  image: z.string().min(1).max(5_600_000),
});
