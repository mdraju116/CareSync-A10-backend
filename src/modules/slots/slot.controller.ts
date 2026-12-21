import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { createSlotSchema, slotListQuerySchema, updateSlotSchema } from "./slot.validation.js";
import { createOwnSlot, deleteOwnSlot, listOwnSlots, listPublicSlots, updateOwnSlot } from "./slot.service.js";

export async function listPublicSlotsController(request: Request, response: Response): Promise<void> {
  const parsed = slotListQuerySchema.safeParse(request.query);
  if (!parsed.success) throw new ApiError(400, "Slot filters are invalid.", parsed.error.issues);
  const slots = await listPublicSlots(parsed.data);
  response.status(200).json(createApiResponse("Available slots loaded.", slots));
}

export async function listOwnSlotsController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const slots = await listOwnSlots(request.authUser.id);
  response.status(200).json(createApiResponse("Your slots loaded.", slots));
}

export async function createSlotController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = createSlotSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Slot details are invalid.", parsed.error.issues);
  const slot = await createOwnSlot(request.authUser.id, parsed.data);
  response.status(201).json(createApiResponse("Slot created.", slot));
}

export async function updateSlotController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const parsed = updateSlotSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Slot details are invalid.", parsed.error.issues);
  const slot = await updateOwnSlot(request.authUser.id, String(request.params.slotId), parsed.data);
  response.status(200).json(createApiResponse("Slot updated.", slot));
}

export async function deleteSlotController(request: Request, response: Response): Promise<void> {
  if (!request.authUser) throw new ApiError(401, "Authentication is required.");
  const slot = await deleteOwnSlot(request.authUser.id, String(request.params.slotId));
  response.status(200).json(createApiResponse("Slot deleted.", slot));
}
