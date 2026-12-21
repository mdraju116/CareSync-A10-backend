import type { Request, RequestHandler, Response } from "express";
import { env } from "../../config/env.js";
import { ApiError } from "../../utils/ApiError.js";
import { createApiResponse } from "../../utils/ApiResponse.js";
import { getSessionUser, login, loginWithGoogle, register } from "./auth.service.js";
import { googleLoginSchema, loginSchema, registerSchema } from "./auth.validation.js";

const sessionCookieName = "caresync_session";
const sessionCookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: env.nodeEnv === "production" ? "none" as const : "lax" as const,
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function setSessionCookie(response: Response, token: string): void {
  response.cookie(sessionCookieName, token, sessionCookieOptions);
}

export async function registerController(request: Request, response: Response): Promise<void> {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Registration details are invalid.", parsed.error.issues);
  const result = await register(parsed.data);
  setSessionCookie(response, result.token);
  response.status(201).json(createApiResponse("Account registered successfully.", { user: result.user }));
}

export async function loginController(request: Request, response: Response): Promise<void> {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Login details are invalid.", parsed.error.issues);
  const result = await login(parsed.data.email, parsed.data.password);
  setSessionCookie(response, result.token);
  response.status(200).json(createApiResponse("Logged in successfully.", { user: result.user }));
}

export async function googleLoginController(request: Request, response: Response): Promise<void> {
  const parsed = googleLoginSchema.safeParse(request.body);
  if (!parsed.success) throw new ApiError(400, "Google ID token is required.", parsed.error.issues);
  const result = await loginWithGoogle(parsed.data.idToken);
  setSessionCookie(response, result.token);
  response.status(200).json(createApiResponse("Logged in successfully.", { user: result.user }));
}

export async function sessionController(request: Request, response: Response): Promise<void> {
  const token = request.cookies?.[sessionCookieName];
  if (typeof token !== "string") throw new ApiError(401, "Authentication is required.");
  const user = await getSessionUser(token);
  response.status(200).json(createApiResponse("Current session loaded.", { user }));
}

export const logoutController: RequestHandler = (_request, response) => {
  response.clearCookie(sessionCookieName, {
    httpOnly: sessionCookieOptions.httpOnly,
    secure: sessionCookieOptions.secure,
    sameSite: sessionCookieOptions.sameSite,
    path: sessionCookieOptions.path,
  });
  response.status(200).json(createApiResponse("Logged out successfully.", null));
};
