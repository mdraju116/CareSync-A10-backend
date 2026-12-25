import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { User, type UserRole } from "./user.model.js";

const publicUserFields = "name email role phone avatarUrl isActive createdAt updatedAt";

export async function getOwnProfile(userId: string) {
  const user = await User.findById(userId).select(publicUserFields).lean();
  if (!user) throw new ApiError(404, "User account was not found.");
  return user;
}

export async function updateOwnProfile(userId: string, input: { name?: string; phone?: string }) {
  const user = await User.findByIdAndUpdate(userId, { $set: input }, { returnDocument: "after", runValidators: true })
    .select(publicUserFields)
    .lean();
  if (!user) throw new ApiError(404, "User account was not found.");
  return user;
}

function decodeAvatar(image: string): { mimeType: string; base64: string; bytes: Buffer } {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z\d+/]+={0,2})$/.exec(image);
  if (!match || match[2].length % 4 !== 0) throw new ApiError(400, "Avatar must be a base64 PNG, JPEG, or WebP data URL.");
  const [, mimeType, base64] = match;
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length === 0 || bytes.length > 4 * 1024 * 1024) throw new ApiError(400, "Avatar image must be smaller than 4 MB.");

  const isPng = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp = bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  if ((mimeType === "image/png" && !isPng) || (mimeType === "image/jpeg" && !isJpeg) || (mimeType === "image/webp" && !isWebp)) {
    throw new ApiError(400, "Avatar content does not match its image type.");
  }
  return { mimeType, base64, bytes };
}

export async function uploadOwnAvatar(userId: string, image: string) {
  if (!env.imgbbApiKey) throw new ApiError(503, "Image uploads are not configured.");
  const decoded = decodeAvatar(image);
  const form = new FormData();
  form.append("image", decoded.base64);
  try {
    const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(env.imgbbApiKey)}`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new ApiError(502, "Image hosting did not accept the upload.");
    const result: unknown = await response.json();
    if (!result || typeof result !== "object" || !("success" in result) || result.success !== true || !("data" in result)) {
      throw new ApiError(502, "Image hosting returned an invalid response.");
    }
    const data = result.data;
    if (!data || typeof data !== "object" || !("url" in data) || typeof data.url !== "string") {
      throw new ApiError(502, "Image hosting did not return an image URL.");
    }
    let imageUrl: URL;
    try {
      imageUrl = new URL(data.url);
    } catch {
      throw new ApiError(502, "Image hosting returned an invalid image URL.");
    }
    if (imageUrl.protocol !== "https:" || !imageUrl.hostname.endsWith(".ibb.co")) {
      throw new ApiError(502, "Image hosting returned an unexpected image URL.");
    }
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { avatarUrl: imageUrl.toString() } },
      { returnDocument: "after", runValidators: true },
    ).select(publicUserFields).lean();
    if (!user) throw new ApiError(404, "User account was not found.");
    return { user, avatarUrl: imageUrl.toString(), sizeBytes: decoded.bytes.length, contentType: decoded.mimeType };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new ApiError(504, "Image upload took too long. Please try again.");
    }
    throw new ApiError(503, "Image hosting is temporarily unavailable.");
  }
}

export async function listAdminUsers(query: { page: number; limit: number; q?: string; role?: UserRole; status?: "Active" | "Suspended" }) {
  const filter: Record<string, unknown> = {};
  if (query.q) {
    const search = query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
    ];
  }
  if (query.role) filter.role = query.role;
  if (query.status) filter.isActive = query.status === "Active";
  const skip = (query.page - 1) * query.limit;
  const [users, total] = await Promise.all([
    User.find(filter).select(publicUserFields).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
    User.countDocuments(filter),
  ]);
  return { users, pagination: { page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) } };
}

export async function updateAdminUser(actorId: string, userId: string, input: { role?: UserRole; isActive?: boolean }) {
  if (!/^[a-f\d]{24}$/i.test(userId)) throw new ApiError(400, "User ID is invalid.");
  if (actorId === userId) throw new ApiError(409, "You cannot change your own role or account status.");
  const current = await User.findById(userId).select("role isActive");
  if (!current) throw new ApiError(404, "User account was not found.");
  const demotesActiveAdmin = current.role === "Admin" && current.isActive &&
    ((input.role !== undefined && input.role !== "Admin") || input.isActive === false);
  if (demotesActiveAdmin && await User.countDocuments({ role: "Admin", isActive: true }) <= 1) {
    throw new ApiError(409, "At least one active admin account must remain.");
  }
  const user = await User.findByIdAndUpdate(userId, { $set: input }, { returnDocument: "after", runValidators: true })
    .select(publicUserFields)
    .lean();
  if (!user) throw new ApiError(404, "User account was not found.");
  return user;
}
