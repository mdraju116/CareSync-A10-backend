import { z } from "zod";

export const chatSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "model"]),
    content: z.string().trim().min(1).max(2000),
  })).min(1).max(12).refine((messages) => messages[messages.length - 1]?.role === "user", "The latest message must be from the user."),
});
