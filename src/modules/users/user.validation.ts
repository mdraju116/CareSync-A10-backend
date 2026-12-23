import { z } from "zod";

export const updateOwnProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one profile field is required.");

export const uploadAvatarSchema = z.object({
  image: z.string().min(1).max(5_600_000),
});

export const adminUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(100).optional(),
  role: z.enum(["Admin", "Operator", "User"]).optional(),
  status: z.enum(["Active", "Suspended"]).optional(),
});

export const updateAdminUserSchema = z.object({
  role: z.enum(["Admin", "Operator", "User"]).optional(),
  isActive: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one account field is required.");
