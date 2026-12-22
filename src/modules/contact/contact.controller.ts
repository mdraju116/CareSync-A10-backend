import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { SupportTicket } from "./support-ticket.model.js";
import { createSupportTicketSchema } from "./contact.validation.js";

export async function createSupportTicketController(request: Request, response: Response): Promise<void> {
  const parsed = createSupportTicketSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Support request details are invalid.", parsed.error.issues);
  const ticket = await SupportTicket.create(parsed.data);
  response.status(201).json(createApiResponse("Support request submitted.", {
    ticketId: ticket._id,
    status: ticket.status,
    createdAt: ticket.createdAt,
  }));
}
