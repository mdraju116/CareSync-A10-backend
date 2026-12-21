import type { Request, Response } from "express";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { createDepartmentSchema, updateDepartmentSchema } from "./department.validation.js";
import { createDepartment, deactivateDepartment, getDepartment, listDepartments, updateDepartment } from "./department.service.js";

export async function listDepartmentsController(_request: Request, response: Response): Promise<void> {
  const departments = await listDepartments();
  response.status(200).json(createApiResponse("Departments loaded.", departments));
}

export async function getDepartmentController(request: Request, response: Response): Promise<void> {
  const department = await getDepartment(String(request.params.departmentId));
  response.status(200).json(createApiResponse("Department loaded.", department));
}

export async function createDepartmentController(request: Request, response: Response): Promise<void> {
  const parsed = createDepartmentSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Department details are invalid.", parsed.error.issues);
  const department = await createDepartment(parsed.data);
  response.status(201).json(createApiResponse("Department created.", department));
}

export async function updateDepartmentController(request: Request, response: Response): Promise<void> {
  const parsed = updateDepartmentSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Department details are invalid.", parsed.error.issues);
  const department = await updateDepartment(String(request.params.departmentId), parsed.data);
  response.status(200).json(createApiResponse("Department updated.", department));
}

export async function deactivateDepartmentController(request: Request, response: Response): Promise<void> {
  const department = await deactivateDepartment(String(request.params.departmentId));
  response.status(200).json(createApiResponse("Department deactivated.", department));
}
