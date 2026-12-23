import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { Doctor } from "../doctors/doctor.model.js";
import { Department } from "../departments/department.model.js";
import { User } from "../users/user.model.js";
import type { RegisterInput } from "./auth.validation.js";

const passwordCost = 12;
const googleClient = new OAuth2Client();

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatarUrl?: string;
}

export type UserRole = "Admin" | "Operator" | "User";

function toPublicUser(user: { _id: mongoose.Types.ObjectId; name: string; email: string; role: UserRole; phone?: string | null; avatarUrl?: string | null }): PublicUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    ...(user.phone ? { phone: user.phone } : {}),
    ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
  };
}

export function createSessionToken(user: { _id: mongoose.Types.ObjectId; role: UserRole }): string {
  return jwt.sign({ role: user.role }, env.jwtSecret, {
    algorithm: "HS256",
    subject: user._id.toString(),
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  });
}

export async function register(input: RegisterInput): Promise<{ user: PublicUser; token: string }> {
  const passwordHash = await bcrypt.hash(input.password, passwordCost);
  const user = new User({
    name: input.name,
    email: input.email,
    passwordHash,
    role: input.role,
    ...(input.phone ? { phone: input.phone } : {}),
  });

  try {
    await user.save();
    if (input.role === "Operator" && input.doctor) {
      try {
        const department = await Department.findOne({ _id: input.doctor.departmentId, isActive: true }).select("_id");
        if (!department) throw new ApiError(400, "Choose an active department for your doctor profile.");
        const { departmentId, ...doctorDetails } = input.doctor;
        await Doctor.create({ ...doctorDetails, department: department._id, user: user._id });
      } catch (error) {
        await User.deleteOne({ _id: user._id });
        throw error;
      }
    }
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new ApiError(409, "An account with this email or doctor registration number already exists.");
    }
    if (error instanceof mongoose.Error.ValidationError) {
      throw new ApiError(400, "Registration details are invalid.", error.errors);
    }
    throw error;
  }

  return { user: toPublicUser(user), token: createSessionToken(user) };
}

export async function login(email: string, password: string): Promise<{ user: PublicUser; token: string }> {
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user?.passwordHash || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, "Email or password is incorrect.");
  }
  return { user: toPublicUser(user), token: createSessionToken(user) };
}

export async function loginWithGoogle(idToken: string): Promise<{ user: PublicUser; token: string }> {
  if (!env.googleClientId) {
    throw new ApiError(503, "Google login is not configured.");
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({ idToken, audience: env.googleClientId });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(401, "Google ID token is invalid or expired.");
  }

  if (!payload?.email || payload.email_verified !== true) {
    throw new ApiError(401, "A verified Google account is required.");
  }

  let user = await User.findOne({ email: payload.email.toLowerCase() });
  if (user) {
    if (!user.isActive) throw new ApiError(403, "This account is inactive.");
  } else {
    user = await User.create({
      name: payload.name?.trim() || payload.email,
      email: payload.email,
      ...(payload.picture ? { avatarUrl: payload.picture } : {}),
      role: "User",
    });
  }

  return { user: toPublicUser(user), token: createSessionToken(user) };
}

export async function getSessionUser(token: string): Promise<PublicUser> {
  let subject: string;
  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
    if (typeof payload === "string" || typeof payload.sub !== "string") throw new Error("Invalid token subject.");
    subject = payload.sub;
  } catch {
    throw new ApiError(401, "Session is invalid or expired.");
  }

  const user = await User.findById(subject);
  if (!user || !user.isActive) throw new ApiError(401, "Session is invalid or expired.");
  return toPublicUser(user);
}

export async function seedInitialAdmin(): Promise<void> {
  if (!env.initialAdminEmail || !env.initialAdminName || !env.initialAdminPassword) return;
  if (await User.exists({ role: "Admin" })) return;

  const passwordHash = await bcrypt.hash(env.initialAdminPassword, passwordCost);
  try {
    await User.create({
      name: env.initialAdminName,
      email: env.initialAdminEmail,
      passwordHash,
      role: "Admin",
    });
    console.info("Initial admin account created from configured environment values.");
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      console.info("Initial admin account was not created because the configured email already exists.");
      return;
    }
    throw error;
  }
}

function isDuplicateKeyError(error: unknown): error is { code: number } {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}
