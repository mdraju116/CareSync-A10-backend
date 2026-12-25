import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { env } from "../../config/env.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { abandonPendingAppointmentCheckout, handlePaymentCallback, initiateAppointmentPayment, listAdminPayments, listOperatorPayments, listPatientPayments } from "./payment.service.js";

export async function initiatePaymentController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const appointmentId = typeof request.body?.appointmentId === "string" ? request.body.appointmentId : "";
  const clientOrigin = typeof request.body?.clientOrigin === "string" ? request.body.clientOrigin : "";
  const payment = await initiateAppointmentPayment(request.authUser.id, appointmentId, clientOrigin);
  response.status(201).json(createApiResponse("Payment session created.", payment));
}

export async function abandonPendingAppointmentCheckoutController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const result = await abandonPendingAppointmentCheckout(request.authUser.id, String(request.params.appointmentId));
  response.status(200).json(createApiResponse("Pending checkout was abandoned.", result));
}

function callbackPayload(request: Request): Record<string, unknown> {
  const payload = request.method === "GET" ? request.query : request.body;
  return payload as Record<string, unknown>;
}

export async function paymentCallbackController(request: Request, response: Response): Promise<void> {
  const kind = request.params.kind;
  if (kind !== "success" && kind !== "fail" && kind !== "cancel" && kind !== "ipn") {
    throw new ApiError(404, "Payment callback was not found.");
  }
  const payment = await handlePaymentCallback(kind, callbackPayload(request));
  if (kind !== "ipn") {
    const storedOrigin = payment?.clientOrigin;
    const origin = storedOrigin && env.clientOrigins.has(storedOrigin)
      ? storedOrigin
      : Array.from(env.clientOrigins)[0];
    if (!origin) throw new ApiError(500, "No allowed frontend return origin is configured.");
    const resultUrl = new URL("/payment-result", origin);
    resultUrl.searchParams.set(
      "status",
      payment?.status === "Paid" ? "success" : payment?.status === "Cancelled" ? "cancelled" : "failed",
    );
    if (payment?.appointment) resultUrl.searchParams.set("appointmentId", String(payment.appointment));
    response.redirect(303, resultUrl.toString());
    return;
  }
  const paid = payment?.status === "Paid";
  response.status(200).json(createApiResponse(
    paid ? "Payment validated and appointment confirmed." : `Payment ${payment?.status?.toLowerCase() ?? "callback received"}.`,
    payment,
  ));
}

export async function listMyPaymentsController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const payments = await listPatientPayments(request.authUser.id);
  response.status(200).json(createApiResponse("Payment history loaded.", payments));
}

export async function listAdminPaymentsController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const page = Number(request.query.page ?? 1);
  const limit = Number(request.query.limit ?? 25);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ApiError(400, "Payment pagination is invalid.");
  }
  const result = await listAdminPayments(page, limit);
  response.status(200).json(createApiResponse("Payment transactions loaded.", result));
}

export async function listOperatorPaymentsController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const page = Number(request.query.page ?? 1);
  const limit = Number(request.query.limit ?? 25);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ApiError(400, "Payment pagination is invalid.");
  }
  const result = await listOperatorPayments(request.authUser.id, page, limit);
  response.status(200).json(createApiResponse("Doctor payment transactions loaded.", result));
}
