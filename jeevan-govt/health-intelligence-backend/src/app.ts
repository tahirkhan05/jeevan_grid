import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { callsRouter } from "./modules/calls/calls.routes";
import { doctorRouter } from "./modules/doctor/doctor.routes";
import { governmentAnalyticsRoutes } from "./modules/governmentAnalytics/governmentAnalytics.routes";

export const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "health-intelligence-backend",
    demoMode: env.DEMO_MODE
  });
});

app.use("/api/calls", callsRouter);
app.use("/api/doctor", doctorRouter);
app.use("/api/government", governmentAnalyticsRoutes);
