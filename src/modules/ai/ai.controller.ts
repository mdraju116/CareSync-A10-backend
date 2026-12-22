import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { chatWithAssistant } from "./ai.service.js";
import { chatSchema } from "./ai.validation.js";

export async function chatController(request: Request, response: Response): Promise<void> {
  const parsed = chatSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Chat messages are invalid.", parsed.error.issues);
  const result = await chatWithAssistant(parsed.data.messages);
  response.status(200).json(createApiResponse("AI response generated.", result));
}
