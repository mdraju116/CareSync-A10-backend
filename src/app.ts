import { requireDatabaseConnection } from "./middlewares/database.middleware.js";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { notFound } from "./middlewares/notFound.middleware.js";
import { requestLogger } from "./middlewares/requestLogger.middleware.js";
import { ApiError } from "./utils/ApiError.js";
import { asyncHandler } from "./utils/asyncHandler.js";
import { createApiResponse } from "./utils/ApiResponse.js";
import { authRouter } from "./modules/auth/auth.route.js";
import { departmentRouter } from "./modules/departments/department.route.js";
import { doctorRouter } from "./modules/doctors/doctor.route.js";
import { slotRouter } from "./modules/slots/slot.route.js";
import { appointmentRouter } from "./modules/appointments/appointment.route.js";
import { paymentRouter } from "./modules/payments/payment.route.js";
import { analyticsRouter } from "./modules/analytics/analytics.route.js";
import { aiRouter } from "./modules/ai/ai.route.js";
import { contactRouter } from "./modules/contact/contact.route.js";
import { reviewRouter } from "./modules/reviews/review.route.js";
import { userRouter } from "./modules/users/user.route.js";

const app = express();

app.get("/", (_request, response) => {
  response.status(200).json(
    createApiResponse("Welcome to the CareSync API", {
      service: "caresync-backend",
      status: "ok",
      health: "/api/health",
    }),
  );
});

app.use(requestLogger);
const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin || env.clientOrigins.has(origin)) {
      callback(null, true);
      return;
    }

    callback(new ApiError(403, "Origin is not allowed by CORS."));
  },
  credentials: true,
});

app.use((request, response, next) => {
  if (/^\/api\/payments\/callback\/(?:success|fail|cancel|ipn)$/.test(request.path)) {
    next();
    return;
  }
  corsMiddleware(request, response, next);
});
app.use(express.json({ limit: "6mb" }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.use("/api", requireDatabaseConnection);

app.use("/api/auth", authRouter);
app.use("/api/departments", departmentRouter);
app.use("/api/doctors", doctorRouter);
app.use("/api/slots", slotRouter);
app.use("/api/appointments", appointmentRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/ai", aiRouter);
app.use("/api/contact", contactRouter);
app.use("/api/users", userRouter);

app.get("/api/health", (_request, response) => {
  response.status(200).json(
    createApiResponse("CareSync API is healthy", {
      service: "caresync-backend",
      status: "ok",
    }),
  );
});

if (env.nodeEnv !== "production") {
  app.get(
    "/api/_dev/error",
    asyncHandler(async () => {
      throw new Error("Controlled development error.");
    }),
  );
}

app.use(notFound);
app.use(errorHandler);

export default app;
