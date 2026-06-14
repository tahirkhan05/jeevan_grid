import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { sendSuccess } from "../../utils/http";
import { calculateGeminiRiskAssessment, listHighRiskAssessments } from "./risk.service";

const geminiRiskCalculationSchema = z.object({
  patientId: z.string().trim().min(1, "patientId is required"),
  visitId: z.string().trim().min(1, "visitId is required"),
});

export async function calculateGeminiRiskAssessmentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await calculateGeminiRiskAssessment(geminiRiskCalculationSchema.parse(req.body));
    return sendSuccess(res, "Gemini risk assessment generated successfully", data, 201);
  } catch (error) {
    return next(error);
  }
}

export async function listHighRiskAssessmentsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await listHighRiskAssessments();
    return sendSuccess(res, "High-risk patients fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}
