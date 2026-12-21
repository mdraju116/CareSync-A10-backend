import { Router } from "express";
import { authenticate, authorizeRoles } from "../auth/auth.middleware.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  createDepartmentController,
  deactivateDepartmentController,
  getDepartmentController,
  listDepartmentsController,
  updateDepartmentController,
} from "./department.controller.js";

export const departmentRouter = Router();

departmentRouter.get("/", asyncHandler(listDepartmentsController));
departmentRouter.get("/:departmentId", asyncHandler(getDepartmentController));
departmentRouter.post("/", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(createDepartmentController));
departmentRouter.patch("/:departmentId", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(updateDepartmentController));
departmentRouter.delete("/:departmentId", asyncHandler(authenticate), authorizeRoles("Admin"), asyncHandler(deactivateDepartmentController));
