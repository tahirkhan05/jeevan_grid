import { Router } from "express";
import { governmentAnalyticsController } from "./governmentAnalytics.controller";

export const governmentAnalyticsRoutes = Router();

governmentAnalyticsRoutes.get("/dashboard", governmentAnalyticsController.getDashboard);
governmentAnalyticsRoutes.get("/heatmap", governmentAnalyticsController.getHeatmap);
governmentAnalyticsRoutes.get("/trends", governmentAnalyticsController.getTrends);
governmentAnalyticsRoutes.get("/readiness-score", governmentAnalyticsController.getReadinessScores);
governmentAnalyticsRoutes.get("/medicine-demand", governmentAnalyticsController.getMedicineDemand);
governmentAnalyticsRoutes.get("/ambulance-pressure", governmentAnalyticsController.getAmbulancePressure);
governmentAnalyticsRoutes.get("/doctor-shortage", governmentAnalyticsController.getDoctorShortage);
governmentAnalyticsRoutes.get("/alerts", governmentAnalyticsController.getAlerts);
governmentAnalyticsRoutes.get("/case-drilldown", governmentAnalyticsController.getCaseDrilldown);
governmentAnalyticsRoutes.post(
  "/gemini/analyze-readiness",
  governmentAnalyticsController.analyzeReadinessWithGemini
);
