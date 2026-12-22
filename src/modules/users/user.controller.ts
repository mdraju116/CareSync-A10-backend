import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { getOwnProfile, listAdminUsers, updateAdminUser, updateOwnProfile, uploadOwnAvatar } from "./user.service.js";
import { adminUsersQuerySchema, updateAdminUserSchema, updateOwnProfileSchema, uploadAvatarSchema } from "./user.validation.js";

export async function getOwnProfileController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const user = await getOwnProfile(request.authUser.id);
  response.status(200).json(createApiResponse("Profile loaded.", { user }));
}

export async function updateOwnProfileController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = updateOwnProfileSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Profile details are invalid.", parsed.error.issues);
  const user = await updateOwnProfile(request.authUser.id, parsed.data);
  response.status(200).json(createApiResponse("Profile updated.", { user }));
}

export async function uploadOwnAvatarController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = uploadAvatarSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Avatar image is invalid.", parsed.error.issues);
  const result = await uploadOwnAvatar(request.authUser.id, parsed.data.image);
  response.status(200).json(createApiResponse("Avatar uploaded.", result));
}

export async function getAdminUsersController(request: Request, response: Response): Promise<void> {
  const parsed = adminUsersQuerySchema.safeParse(request.query);
  if (!parsed.success) throw new ApiError(400, "User pagination is invalid.", parsed.error.issues);
  const result = await listAdminUsers(parsed.data.page, parsed.data.limit);
  response.status(200).json(createApiResponse("User accounts loaded.", result));
}

export async function updateAdminUserController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = updateAdminUserSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Admin account update is invalid.", parsed.error.issues);
  const user = await updateAdminUser(request.authUser.id, String(request.params.userId), parsed.data);
  response.status(200).json(createApiResponse("User account updated.", { user }));
}
