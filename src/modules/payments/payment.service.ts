import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { Appointment } from "../appointments/appointment.model.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Slot } from "../slots/slot.model.js";
import { User } from "../users/user.model.js";
import { Payment } from "./payment.model.js";
import { ensurePaidOnlineAppointmentRoom } from "../appointments/appointment-video.service.js";

type GatewayRecord = Record<string, unknown>;

function gatewayBaseUrl(): string {
  return env.sslcommerzIsLive ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com";
}

function requireGatewayConfig(): { storeId: string; storePassword: string } {
  if (!env.sslcommerzStoreId || !env.sslcommerzStorePassword) {
    throw new ApiError(503, "SSLCommerz credentials are not configured.");
  }
  return { storeId: env.sslcommerzStoreId, storePassword: env.sslcommerzStorePassword };
}

async function gatewayRequest(url: URL, init: RequestInit): Promise<GatewayRecord> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new ApiError(502, "SSLCommerz could not process the request.");
  const data: unknown = await response.json();
  if (!data || typeof data !== "object") throw new ApiError(502, "SSLCommerz returned an invalid response.");
  return data as GatewayRecord;
}

export async function listAdminPayments(page: number, limit: number) {
  const [transactions, total] = await Promise.all([
    Payment.find({})
      .select("appointment patient tranId bankTransactionId amount currency status paidAt createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({ path: "patient", select: "name email" })
      .populate({
        path: "appointment",
        select: "date startTime endTime status doctor",
        populate: { path: "doctor", select: "specialty registrationNumber clinicName" },
      })
      .lean(),
    Payment.countDocuments({}),
  ]);
  return { transactions, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function listPatientPayments(patientId: string) {
  return Payment.find({ patient: patientId, status: { $in: ["Paid", "Failed"] } })
    .select("appointment tranId bankTransactionId amount currency status paidAt createdAt updatedAt")
    .sort({ createdAt: -1 })
    .populate({
      path: "appointment",
      select: "doctor",
      populate: {
        path: "doctor",
        select: "user registrationNumber",
        populate: { path: "user", select: "name" },
      },
    })
    .lean();
}

export async function listOperatorPayments(userId: string, page: number, limit: number) {
  const doctor = await Doctor.findOne({ user: userId }).select("_id");
  if (!doctor) throw new ApiError(404, "Doctor profile was not found for this operator.");
  const appointmentIds = await Appointment.find({ doctor: doctor._id }).distinct("_id");
  const [transactions, total] = await Promise.all([
    Payment.aggregate([
      { $match: { appointment: { $in: appointmentIds }, status: { $in: ["Paid", "Failed"] } } },
      { $lookup: { from: Appointment.collection.name, localField: "appointment", foreignField: "_id", as: "appointment" } },
      { $unwind: "$appointment" },
      { $sort: { "appointment.date": -1, "appointment.startTime": -1, paidAt: -1, createdAt: -1 } },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $lookup: { from: User.collection.name, localField: "patient", foreignField: "_id", as: "patient" } },
      { $unwind: { path: "$patient", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          tranId: 1,
          bankTransactionId: 1,
          amount: 1,
          currency: 1,
          status: 1,
          paidAt: 1,
          createdAt: 1,
          patient: { _id: "$patient._id", name: "$patient.name", email: "$patient.email" },
          appointment: {
            _id: "$appointment._id",
            date: "$appointment.date",
            startTime: "$appointment.startTime",
            endTime: "$appointment.endTime",
            status: "$appointment.status",
          },
        },
      },
    ]),
    Payment.countDocuments({ appointment: { $in: appointmentIds }, status: { $in: ["Paid", "Failed"] } }),
  ]);
  return { transactions, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function initiateAppointmentPayment(patientId: string, appointmentId: string, clientOrigin: string) {
  if (!/^[a-f\d]{24}$/i.test(appointmentId)) throw new ApiError(400, "Appointment ID is invalid.");
  if (!env.clientOrigins.has(clientOrigin)) throw new ApiError(400, "Frontend return origin is not allowed.");
  const config = requireGatewayConfig();
  const appointment = await Appointment.findOne({ _id: appointmentId, patient: patientId, status: "Pending" });
  if (!appointment) throw new ApiError(404, "Pending appointment was not found for this patient.");
  if (appointment.consultationFee <= 0) throw new ApiError(400, "A payment cannot be started for a zero-fee appointment.");
  const existing = await Payment.findOne({ appointment: appointment._id });
  if (existing) throw new ApiError(409, "A payment session already exists for this appointment.");
  const patient = await User.findById(patientId).select("name email phone");
  if (!patient) throw new ApiError(404, "Patient account was not found.");

  const tranId = `CS-${randomUUID()}`;
  const callbackBase = `${env.apiBaseUrl}/api/payments/callback`;
  const form = new URLSearchParams({
    store_id: config.storeId,
    store_passwd: config.storePassword,
    total_amount: appointment.consultationFee.toFixed(2),
    currency: "BDT",
    tran_id: tranId,
    success_url: `${callbackBase}/success`,
    fail_url: `${callbackBase}/fail`,
    cancel_url: `${callbackBase}/cancel`,
    ipn_url: `${callbackBase}/ipn`,
    shipping_method: "NO",
    product_name: "CareSync doctor appointment",
    product_category: "Healthcare service",
    product_profile: "service",
    cus_name: patient.name,
    cus_email: patient.email,
    cus_add1: "Bangladesh",
    cus_city: "Dhaka",
    cus_country: "Bangladesh",
    cus_phone: patient.phone || "00000000000",
    value_a: String(appointment._id),
  });
  const gateway = await gatewayRequest(new URL(`${gatewayBaseUrl()}/gwprocess/v4/api.php`), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form,
  });
  if (gateway.status !== "SUCCESS" || typeof gateway.GatewayPageURL !== "string" || typeof gateway.sessionkey !== "string") {
    throw new ApiError(502, "SSLCommerz could not create a payment session.");
  }

  try {
    const payment = await Payment.create({
      appointment: appointment._id,
      patient: patient._id,
      tranId,
      sessionKey: gateway.sessionkey,
      clientOrigin,
      amount: appointment.consultationFee,
    });
    return { paymentId: payment._id, tranId, amount: payment.amount, currency: payment.currency, gatewayUrl: gateway.GatewayPageURL };
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      throw new ApiError(409, "A payment session already exists for this appointment.");
    }
    throw error;
  }
}

export async function abandonPendingAppointmentCheckout(patientId: string, appointmentId: string) {
  if (!/^[a-f\d]{24}$/i.test(appointmentId)) throw new ApiError(400, "Appointment ID is invalid.");

  const session = await mongoose.startSession();
  let abandoned = false;
  try {
    await session.withTransaction(async () => {
      abandoned = false;
      const appointment = await Appointment.findOne({ _id: appointmentId, patient: patientId, status: "Pending" }).session(session);
      if (!appointment) return;

      const paidPayment = await Payment.exists({ appointment: appointment._id, patient: patientId, status: "Paid" }).session(session);
      if (paidPayment) return;

      const cancelled = await Appointment.findOneAndUpdate(
        { _id: appointment._id, patient: patientId, status: "Pending" },
        { $set: { status: "Cancelled" } },
        { returnDocument: "after", session },
      );
      if (!cancelled) return;

      await Payment.updateOne(
        { appointment: appointment._id, patient: patientId, status: "Pending" },
        { $set: { status: "Cancelled" } },
        { session },
      );
      await Slot.updateOne({ _id: appointment.slot, isBooked: true }, { $set: { isBooked: false } }, { session });
      abandoned = true;
    });
  } finally {
    await session.endSession();
  }
  return { abandoned };
}

async function resolveValidationIdByTransactionId(tranId: string, config: { storeId: string; storePassword: string }): Promise<string> {
  const lookupUrl = new URL(`${gatewayBaseUrl()}/validator/api/merchantTransIDvalidationAPI.php`);
  lookupUrl.search = new URLSearchParams({ tran_id: tranId, store_id: config.storeId, store_passwd: config.storePassword, format: "json" }).toString();
  const lookup = await gatewayRequest(lookupUrl, { method: "GET" });
  const transactions = Array.isArray(lookup.element) ? lookup.element as GatewayRecord[] : [];
  const validated = transactions.find((transaction) =>
    transaction.tran_id === tranId &&
    (transaction.status === "VALID" || transaction.status === "VALIDATED") &&
    typeof transaction.val_id === "string" &&
    transaction.val_id.length > 0,
  );
  if (!validated || typeof validated.val_id !== "string") {
    throw new ApiError(400, "SSLCommerz has not reported a validated transaction.");
  }
  return validated.val_id;
}

async function validateGatewayTransaction(payload: GatewayRecord) {
  const tranId = typeof payload.tran_id === "string" ? payload.tran_id : "";
  const payment = tranId ? await Payment.findOne({ tranId }) : null;
  if (!payment) throw new ApiError(404, "Payment transaction was not found.");
  if (payment.status === "Paid") return payment;
  const config = requireGatewayConfig();
  const valId = typeof payload.val_id === "string" && payload.val_id
    ? payload.val_id
    : await resolveValidationIdByTransactionId(payment.tranId, config);
  const validationUrl = new URL(`${gatewayBaseUrl()}/validator/api/validationserverAPI.php`);
  validationUrl.search = new URLSearchParams({ val_id: valId, store_id: config.storeId, store_passwd: config.storePassword, format: "json" }).toString();
  const verified = await gatewayRequest(validationUrl, { method: "GET" });
  if (verified.status !== "VALID" && verified.status !== "VALIDATED") throw new ApiError(400, "SSLCommerz did not validate this payment.");
  if (verified.tran_id !== payment.tranId || Number(verified.amount).toFixed(2) !== payment.amount.toFixed(2) || verified.currency !== payment.currency) {
    throw new ApiError(400, "Validated payment details do not match the appointment.");
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const appointment = await Appointment.findOne({
        _id: payment.appointment,
        patient: payment.patient,
        status: { $in: ["Pending", "Cancelled", "Confirmed"] },
      }).session(session);
      if (!appointment) throw new ApiError(409, "Appointment can no longer be confirmed for this payment.");

      if (appointment.status === "Cancelled") {
        const restoredSlot = await Slot.findOneAndUpdate(
          { _id: appointment.slot, isBooked: false },
          { $set: { isBooked: true } },
          { returnDocument: "after", session },
        );
        if (!restoredSlot) {
          throw new ApiError(409, "Payment was verified, but the appointment slot is no longer available. Contact CareSync support.");
        }
      }

      const paid = await Payment.findOneAndUpdate(
        { _id: payment._id, status: { $in: ["Pending", "Cancelled", "Failed"] } },
        { $set: { status: "Paid", validationId: valId, bankTransactionId: typeof verified.bank_tran_id === "string" ? verified.bank_tran_id : undefined, paidAt: new Date() } },
        { returnDocument: "after", session },
      );
      if (!paid) {
        const alreadyPaid = await Payment.findOne({ _id: payment._id, status: "Paid" }).session(session);
        if (!alreadyPaid) throw new ApiError(409, "Payment is no longer pending.");
        return;
      }

      if (appointment.status !== "Confirmed") {
        const confirmed = await Appointment.findOneAndUpdate(
          { _id: appointment._id, patient: payment.patient, status: appointment.status },
          { $set: { status: "Confirmed" } },
          { returnDocument: "after", session },
        );
        if (!confirmed) throw new ApiError(409, "Appointment could not be confirmed for this verified payment.");
      }
      await ensurePaidOnlineAppointmentRoom(appointment._id.toString(), session);
    });
  } finally {
    await session.endSession();
  }
  return Payment.findById(payment._id);
}

export async function handlePaymentCallback(kind: "success" | "fail" | "cancel" | "ipn", payload: GatewayRecord) {
  if (kind === "success" || (kind === "ipn" && payload.status === "SUCCESS")) return validateGatewayTransaction(payload);
  const tranId = typeof payload.tran_id === "string" ? payload.tran_id : "";
  const payment = await Payment.findOne({ tranId, status: "Pending" });
  if (!payment) return payment;
  const nextStatus = kind === "fail" ? "Failed" : "Cancelled";
  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: "Pending" },
    { $set: { status: nextStatus } },
    { returnDocument: "after" },
  );
  if (updated) {
    const cancelledAppointment = await Appointment.findOneAndUpdate(
      { _id: payment.appointment, status: "Pending" },
      { $set: { status: "Cancelled" } },
      { returnDocument: "after" },
    );
    if (cancelledAppointment) {
      await Slot.updateOne({ _id: cancelledAppointment.slot, isBooked: true }, { $set: { isBooked: false } });
    }
  }
  return updated;
}
