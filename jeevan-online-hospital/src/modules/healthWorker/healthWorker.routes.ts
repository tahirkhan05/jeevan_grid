import { Router } from "express";
import {
  createHealthWorkerHandler,
  deleteHealthWorkerHandler,
  getDailyDashboardHandler,
  listHealthWorkerHighRiskPatientsHandler,
  listHealthWorkersHandler,
  listOverdueScreeningsHandler,
  updateHealthWorkerHandler,
} from "./healthWorker.controller";

export const healthWorkerRouter = Router();

healthWorkerRouter.get("/daily-dashboard", getDailyDashboardHandler);
healthWorkerRouter.get("/high-risk-patients", listHealthWorkerHighRiskPatientsHandler);
healthWorkerRouter.get("/overdue-screenings", listOverdueScreeningsHandler);
healthWorkerRouter.get("/", listHealthWorkersHandler);
healthWorkerRouter.post("/", createHealthWorkerHandler);
healthWorkerRouter.put("/:id", updateHealthWorkerHandler);
healthWorkerRouter.delete("/:id", deleteHealthWorkerHandler);
