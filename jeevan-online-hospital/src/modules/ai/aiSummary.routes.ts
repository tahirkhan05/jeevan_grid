import { Router } from "express";
import {
  generateAiSummaryHandler,
  getPatientAiSummaryHandler,
  updateAiSummaryDoctorFeedbackHandler,
} from "./aiSummary.controller";

export const aiSummaryRouter = Router();

aiSummaryRouter.post("/ai-summary/generate", generateAiSummaryHandler);
aiSummaryRouter.get("/patients/:id/ai-summary", getPatientAiSummaryHandler);
aiSummaryRouter.patch("/ai-summary/:id/doctor-feedback", updateAiSummaryDoctorFeedbackHandler);
