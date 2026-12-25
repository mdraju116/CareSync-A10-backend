import { SupportTicket } from "./support-ticket.model.js";

export async function listSupportRequests(page: number, limit: number) {
  const [requests, total] = await Promise.all([
    SupportTicket.find({})
      .select("_id name email subject message status createdAt updatedAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    SupportTicket.countDocuments({}),
  ]);

  return { requests, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function closeSupportRequest(ticketId: string) {
  return SupportTicket.findByIdAndUpdate(ticketId, { status: "Resolved" }, { returnDocument: "after", runValidators: true })
    .select("_id name email subject message status createdAt updatedAt")
    .lean();
}