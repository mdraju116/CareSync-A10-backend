import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { SupportTicket } from "./support-ticket.model.js";
import { createSupportTicketSchema } from "./contact.validation.js";
import { closeSupportRequest, listSupportRequests } from "./contact.service.js";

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

export async function listSupportRequestsController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const page = Number(request.query.page ?? 1);
  const limit = Number(request.query.limit ?? 25);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ApiError(400, "Support request pagination is invalid.");
  }
  const result = await listSupportRequests(page, limit);
  response.status(200).json(createApiResponse("Support requests loaded.", result));
}
export async function closeSupportRequestController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const ticketIdParam = request.params.ticketId;
  const ticketId = typeof ticketIdParam === "string" ? ticketIdParam : "";
  if (!/^[a-f\d]{24}$/i.test(ticketId)) throw new ApiError(400, "Support request ID is invalid.");
  const ticket = await closeSupportRequest(ticketId);
  if (!ticket) throw new ApiError(404, "Support request was not found.");
  response.status(200).json(createApiResponse("Support request closed.", ticket));
}