import { Router } from "express";
import {
  calculateGeminiRiskAssessmentHandler,
  listHighRiskAssessmentsHandler,
} from "./risk.controller";

export const riskAssessmentsRouter = Router();

riskAssessmentsRouter.post("/gemini-calculate", calculateGeminiRiskAssessmentHandler);
riskAssessmentsRouter.get("/high-risk", listHighRiskAssessmentsHandler);
