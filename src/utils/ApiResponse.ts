export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
  errors?: unknown;
}

export function createApiResponse<T>(message: string, data: T): ApiResponse<T> {
  return { success: true, message, data };
}

export function createApiErrorResponse(message: string, errors?: unknown): ApiResponse<never> {
  return errors === undefined
    ? { success: false, message, data: null }
    : { success: false, message, data: null, errors };
}
