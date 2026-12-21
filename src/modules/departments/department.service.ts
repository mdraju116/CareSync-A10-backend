import { ApiError } from "../../utils/ApiError.js";
import { Department } from "./department.model.js";

function createSlug(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export async function listDepartments() {
  return Department.find({ isActive: true }).sort({ name: 1 });
}

export async function getDepartment(departmentId: string) {
  if (!/^[a-f\d]{24}$/i.test(departmentId)) throw new ApiError(400, "Department ID is invalid.");
  const department = await Department.findOne({ _id: departmentId, isActive: true });
  if (!department) throw new ApiError(404, "Department was not found.");
  return department;
}

export async function createDepartment(input: { name: string; description?: string }) {
  try {
    return await Department.create({ ...input, slug: createSlug(input.name) });
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new ApiError(409, "A department with this name already exists.");
    throw error;
  }
}

export async function updateDepartment(departmentId: string, input: { name?: string; description?: string; isActive?: boolean }) {
  if (!/^[a-f\d]{24}$/i.test(departmentId)) throw new ApiError(400, "Department ID is invalid.");
  const update = {
    ...input,
    ...(input.name ? { slug: createSlug(input.name) } : {}),
  };
  try {
    const department = await Department.findByIdAndUpdate(departmentId, update, { new: true, runValidators: true });
    if (!department) throw new ApiError(404, "Department was not found.");
    return department;
  } catch (error) {
    if (isDuplicateKeyError(error)) throw new ApiError(409, "A department with this name already exists.");
    throw error;
  }
}

export async function deactivateDepartment(departmentId: string) {
  if (!/^[a-f\d]{24}$/i.test(departmentId)) throw new ApiError(400, "Department ID is invalid.");
  const department = await Department.findByIdAndUpdate(departmentId, { isActive: false }, { new: true });
  if (!department) throw new ApiError(404, "Department was not found.");
  return department;
}
