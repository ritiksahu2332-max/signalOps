import express from "express";
import cors from "cors";
import helmet from "helmet";
import { getDatabaseStatus } from "./database/connect.js";

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN ?? "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json({ limit: "1mb" }));

app.get("/api/v1/health", (_req, res) => {
  const databaseStatus = getDatabaseStatus();
  const isDatabaseConnected = databaseStatus === "connected";

  res.status(isDatabaseConnected ? 200 : 503).json({
    success: isDatabaseConnected,
    message: isDatabaseConnected
      ? "SignalOps AI backend is healthy"
      : "Database connection is unavailable",
    data: {
      service: "signalops-api",
      status: isDatabaseConnected ? "operational" : "degraded",
      database: databaseStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    },
  });
});

export default app;
