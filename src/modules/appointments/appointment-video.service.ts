import { randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import type { ClientSession } from "mongoose";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import type { PublicUser, UserRole } from "../auth/auth.service.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Payment } from "../payments/payment.model.js";
import { Slot } from "../slots/slot.model.js";
import { Appointment } from "./appointment.model.js";

type VideoAccess = {
  appId: string;
  roomName: string;
  token: string;
  isModerator: boolean;
  expiresAt: number;
};

function getJaasConfig() {
  if (!env.jaasAppId || !env.jaasApiKeyId || !env.jaasPrivateKey) {
    throw new ApiError(503, "Video consultations are not configured yet.");
  }
  return {
    appId: env.jaasAppId,
    keyId: env.jaasApiKeyId.startsWith(`${env.jaasAppId}/`) ? env.jaasApiKeyId : `${env.jaasAppId}/${env.jaasApiKeyId}`,
    privateKey: env.jaasPrivateKey,
  };
}

async function findAuthorizedAppointment(userId: string, role: UserRole, appointmentId: string) {
  if (!/^[a-f\d]{24}$/i.test(appointmentId)) throw new ApiError(400, "Appointment ID is invalid.");

  if (role === "User") {
    const appointment = await Appointment.findOne({ _id: appointmentId, patient: userId });
    if (!appointment) throw new ApiError(404, "Appointment was not found.");
    return appointment;
  }

  if (role === "Operator") {
    const doctor = await Doctor.findOne({ user: userId }).select("_id");
    if (!doctor) throw new ApiError(404, "Appointment was not found.");
    const appointment = await Appointment.findOne({ _id: appointmentId, doctor: doctor._id });
    if (!appointment) throw new ApiError(404, "Appointment was not found.");
    return appointment;
  }

  throw new ApiError(403, "Only the appointment patient and assigned doctor can access this consultation.");
}

async function assertEligibleAppointment(appointment: Awaited<ReturnType<typeof findAuthorizedAppointment>>) {
  if (!["Confirmed", "In-Progress"].includes(appointment.status)) {
    throw new ApiError(409, "Video consultation is available only for confirmed appointments.");
  }

  const [slot, payment] = await Promise.all([
    Slot.findById(appointment.slot).select("mode"),
    Payment.exists({ appointment: appointment._id, status: "Paid" }),
  ]);
  if (!slot || slot.mode !== "Online") throw new ApiError(409, "Video consultation is available only for online appointments.");
  if (!payment) throw new ApiError(409, "A verified payment is required to access this consultation.");
}

async function ensureRoomName(appointmentId: string, session?: ClientSession): Promise<string | null> {
  let appointmentQuery = Appointment.findById(appointmentId);
  if (session) appointmentQuery = appointmentQuery.session(session);
  const appointment = await appointmentQuery;
  if (!appointment || !["Confirmed", "In-Progress"].includes(appointment.status)) return null;

  let slotQuery = Slot.findById(appointment.slot).select("mode");
  let paymentQuery = Payment.exists({ appointment: appointment._id, status: "Paid" });
  if (session) {
    slotQuery = slotQuery.session(session);
    paymentQuery = paymentQuery.session(session);
  }
  const [slot, paid] = await Promise.all([slotQuery, paymentQuery]);
  if (!slot || slot.mode !== "Online" || !paid) return null;
  if (appointment.videoConsultation?.roomName) return appointment.videoConsultation.roomName;

  const candidateRoomName = `cs-${randomBytes(24).toString("hex")}`;
  let updateQuery = Appointment.findOneAndUpdate(
    { _id: appointment._id, "videoConsultation.roomName": { $exists: false } },
    { $set: { "videoConsultation.roomName": candidateRoomName } },
    { returnDocument: "after", runValidators: true, ...(session ? { session } : {}) },
  );
  if (session) updateQuery = updateQuery.session(session);
  const updated = await updateQuery;
  if (updated?.videoConsultation?.roomName) return updated.videoConsultation.roomName;

  let latestQuery = Appointment.findById(appointment._id);
  if (session) latestQuery = latestQuery.session(session);
  const latest = await latestQuery;
  return latest?.videoConsultation?.roomName ?? null;
}

export async function ensurePaidOnlineAppointmentRoom(appointmentId: string, session: ClientSession): Promise<void> {
  await ensureRoomName(appointmentId, session);
}

function generateToken(user: Pick<PublicUser, "id" | "name" | "email" | "avatarUrl">, roomName: string, isModerator: boolean) {
  const { appId, keyId, privateKey } = getJaasConfig();
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + 60 * 60 * 2;
  const token = jwt.sign(
    {
      aud: "jitsi",
      context: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          ...(user.avatarUrl ? { avatar: user.avatarUrl } : {}),
          ...(isModerator ? { moderator: "true" } : { moderator: "false" }),
        },
        features: {
          livestreaming: "false",
          recording: "false",
          transcription: "false",
          "outbound-call": "false",
        },
      },
      iss: "chat",
      sub: appId,
      room: roomName,
      nbf: now - 10,
      exp: expiresAt,
    },
    privateKey,
    { algorithm: "RS256", header: { alg: "RS256", kid: keyId, typ: "JWT" } },
  );

  return { appId, roomName, token, isModerator, expiresAt } satisfies VideoAccess;
}

export async function startVideoConsultation(user: PublicUser, appointmentId: string): Promise<VideoAccess> {
  if (user.role !== "Operator") throw new ApiError(403, "Only the assigned doctor can start this consultation.");
  const appointment = await findAuthorizedAppointment(user.id, user.role, appointmentId);
  await assertEligibleAppointment(appointment);
  if (appointment.videoConsultation?.endedAt) throw new ApiError(409, "This video consultation has ended.");

  const roomName = await ensureRoomName(appointmentId);
  if (!roomName) throw new ApiError(409, "A room could not be prepared for this appointment.");
  const access = generateToken(user, roomName, true);
  const now = new Date();
  if (appointment.status === "Confirmed") {
    const started = await Appointment.findOneAndUpdate(
      { _id: appointment._id, doctor: appointment.doctor, status: "Confirmed" },
      { $set: { status: "In-Progress", "videoConsultation.startedAt": now } },
      { returnDocument: "after", runValidators: true },
    );
    if (!started) {
      const current = await Appointment.findById(appointment._id);
      if (current?.status !== "In-Progress") throw new ApiError(409, "Appointment changed; refresh and try again.");
      if (!current.videoConsultation?.startedAt) {
        await Appointment.updateOne({ _id: current._id }, { $set: { "videoConsultation.startedAt": now } });
      }
    }
  } else if (!appointment.videoConsultation?.startedAt) {
    await Appointment.updateOne({ _id: appointment._id }, { $set: { "videoConsultation.startedAt": now } });
  }

  return access;
}

export async function accessVideoConsultation(user: PublicUser, appointmentId: string): Promise<VideoAccess> {
  const appointment = await findAuthorizedAppointment(user.id, user.role, appointmentId);
  await assertEligibleAppointment(appointment);
  if (appointment.status !== "In-Progress" || !appointment.videoConsultation?.startedAt) {
    throw new ApiError(409, "The doctor has not started this video consultation yet.");
  }
  if (appointment.videoConsultation.endedAt) throw new ApiError(410, "This video consultation has ended.");
  if (!appointment.videoConsultation.roomName) throw new ApiError(409, "The video room is not available yet.");

  return generateToken(user, appointment.videoConsultation.roomName, user.role === "Operator");
}

function generateAdminToken() {
  const { appId, keyId, privateKey } = getJaasConfig();
  const now = Math.floor(Date.now() / 1000);
  return jwt.sign(
    { aud: "jitsi", iss: "chat", sub: appId, admin: true, nbf: now - 10, exp: now + 60 },
    privateKey,
    { algorithm: "RS256", header: { alg: "RS256", kid: keyId, typ: "JWT" } },
  );
}

export async function endVideoConsultation(user: PublicUser, appointmentId: string): Promise<{ endedAt: Date }> {
  if (user.role !== "Operator") throw new ApiError(403, "Only the assigned doctor can end this consultation.");
  const appointment = await findAuthorizedAppointment(user.id, user.role, appointmentId);
  await assertEligibleAppointment(appointment);
  if (appointment.videoConsultation?.endedAt) return { endedAt: appointment.videoConsultation.endedAt };
  if (appointment.status !== "In-Progress" || !appointment.videoConsultation?.startedAt || !appointment.videoConsultation.roomName) {
    throw new ApiError(409, "This video consultation has not started.");
  }

  const { appId } = getJaasConfig();
  const conferenceFullName = `${appointment.videoConsultation.roomName}@conference.${appId}.8x8.vc`;
  let response: Response;
  try {
    response = await fetch("https://8x8.vc/v1/_jaas/conference-commands/v1/meeting", {
      method: "POST",
      headers: { Authorization: `Bearer ${generateAdminToken()}`, "Content-Type": "application/json", Accept: "*/*" },
      body: JSON.stringify({ action: "DESTROY", payload: { conferenceFullName } }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ApiError(502, "JaaS could not be reached. The consultation is still open; try ending it again.");
  }
  const providerMessage = response.ok ? "" : await response.text().catch(() => "");
  const conferenceAlreadyAbsent = response.status === 404
    || response.status === 410
    || (response.status === 400 && /(?:conference|room).{0,80}(?:not found|does not exist|not exist|not active)|(?:not found|does not exist|not exist|not active).{0,80}(?:conference|room)|no active .{0,200}@conference\./i.test(providerMessage));
  if (!response.ok && !conferenceAlreadyAbsent) {
    const detail = providerMessage.replace(/\\s+/g, " ").trim().slice(0, 180);
    throw new ApiError(502, `JaaS could not end the meeting (HTTP ${response.status}${detail ? `: ${detail}` : ""}). The consultation is still open; try again.`);
  }

  const endedAt = new Date();
  const ended = await Appointment.findOneAndUpdate(
    { _id: appointment._id, "videoConsultation.endedAt": { $exists: false } },
    { $set: { "videoConsultation.endedAt": endedAt } },
    { returnDocument: "after" },
  );
  return { endedAt: ended?.videoConsultation?.endedAt ?? endedAt };
}
