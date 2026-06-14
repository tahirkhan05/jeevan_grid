import type { Request, Response } from "express";
import { ZodError } from "zod";
import { geminiReadinessInputSchema } from "./geminiRecommendation.service";
import { governmentAnalyticsService } from "./governmentAnalytics.service";
import type { HeatmapLayer } from "./governmentAnalytics.types";

const handleControllerError = (res: Response, error: unknown) => {
  console.error(error);
  res.status(500).json({ message: "Failed to load government analytics" });
};

const getDashboard = async (_req: Request, res: Response) => {
  try {
    res.json(await governmentAnalyticsService.getDashboard());
  } catch (error) {
    handleControllerError(res, error);
  }
};

const getHeatmap = async (req: Request, res: Response) => {
  try {
    const layer = (req.query.layer as HeatmapLayer | undefined) ?? "disease-risk";
    res.json(await governmentAnalyticsService.getHeatmap(layer));
  } catch (error) {
    handleControllerError(res, error);
  }
};

const getTrends = async (_req: Request, res: Response) => {
  try {
    res.json(await governmentAnalyticsService.getTrends());
  } catch (error) {
    handleControllerError(res, error);
  }
};

const getReadinessScores = async (_req: Request, res: Response) => {
  try {
    res.json(await governmentAnalyticsService.getReadinessScores());
  } catch (error) {
    handleControllerError(res, error);
  }
};

const getMedicineDemand = async (_req: Request, res: Response) => {
  try {
    res.json(await governmentAnalyticsService.getMedicineDemand());
  } catch (error) {
    handleControllerError(res, error);
  }
};

const getAmbulancePressure = async (_req: Request, res: Response) => {
  try {
    res.json(await governmentAnalyticsService.getAmbulancePressure());
  } catch (error) {
    handleControllerError(res, error);
  }
};

const getDoctorShortage = async (_req: Request, res: Response) => {
  try {
    res.json(await governmentAnalyticsService.getDoctorShortage());
  } catch (error) {
    handleControllerError(res, error);
  }
};

const getAlerts = async (_req: Request, res: Response) => {
  try {
    res.json(await governmentAnalyticsService.getAlerts());
  } catch (error) {
    handleControllerError(res, error);
  }
};

const getCaseDrilldown = async (req: Request, res: Response) => {
  try {
    const areaId = typeof req.query.areaId === "string" ? req.query.areaId : undefined;
    res.json(await governmentAnalyticsService.getCaseDrilldown(areaId));
  } catch (error) {
    handleControllerError(res, error);
  }
};

const analyzeReadinessWithGemini = async (req: Request, res: Response) => {
  try {
    const payload = geminiReadinessInputSchema.parse(req.body);
    res.json(await governmentAnalyticsService.analyzeReadinessWithGemini(payload));
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({
        message: "Invalid readiness analysis payload",
        errors: error.flatten().fieldErrors
      });
      return;
    }

    handleControllerError(res, error);
  }
};

export const governmentAnalyticsController = {
  getDashboard,
  getHeatmap,
  getTrends,
  getReadinessScores,
  getMedicineDemand,
  getAmbulancePressure,
  getDoctorShortage,
  getAlerts,
  getCaseDrilldown,
  analyzeReadinessWithGemini
};
