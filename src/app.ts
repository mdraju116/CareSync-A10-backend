import express from "express";

const app = express();

app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.status(200).json({
    success: true,
    message: "CareSync API is healthy",
    data: {
      service: "caresync-backend",
      status: "ok",
    },
  });
});

export default app;
