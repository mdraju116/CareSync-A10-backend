import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import {
  createSlotController,
  deleteSlotController,
  listOwnSlotsController,
  listPublicSlotsController,
  updateSlotController,
} from "./slot.controller.js";

export const slotRouter = Router();

slotRouter.get("/", asyncHandler(listPublicSlotsController));
slotRouter.get("/me", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(listOwnSlotsController));
slotRouter.post("/", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(createSlotController));
slotRouter.patch("/:slotId", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(updateSlotController));
slotRouter.delete("/:slotId", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(deleteSlotController));
