import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import {
  createDoctorProfileController,
  getOwnDoctorApprovalController,
  getPublicDoctorController,
  listDoctorApplicationsController,
  listPublicDoctorsController,
  updateDoctorStatusController,
  updateDoctorVerificationController,
  updateOwnDoctorProfileController,
} from "./doctor.controller.js";

export const doctorRouter = Router();

doctorRouter.get("/", asyncHandler(listPublicDoctorsController));
doctorRouter.get("/admin/applications", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(listDoctorApplicationsController));
doctorRouter.get("/me", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(getOwnDoctorApprovalController));
doctorRouter.post("/me", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(createDoctorProfileController));
doctorRouter.patch("/me", asyncHandler(authenticate), authorizeRoles("Operator"), asyncHandler(updateOwnDoctorProfileController));
doctorRouter.patch("/:doctorId/status", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(updateDoctorStatusController));
doctorRouter.patch("/:doctorId/verification", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(updateDoctorVerificationController));
doctorRouter.get("/:doctorId", asyncHandler(getPublicDoctorController));
