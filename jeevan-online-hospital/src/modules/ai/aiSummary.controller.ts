import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { sendSuccess } from "../../utils/http";
import {
  generateFreshAiSummary,
  getLatestPatientAiSummary,
  updateAiSummaryDoctorFeedback,
} from "../risk/risk.service";

const aiSummaryGenerationSchema = z.object({
  patientId: z.string().trim().min(1, "patientId is required"),
  visitId: z.string().trim().min(1, "visitId is required"),
  riskAssessmentId: z.string().trim().min(1, "riskAssessmentId is required"),
});

const doctorFeedbackSchema = z.object({
  doctorFeedback: z.string().trim().optional(),
  reviewedByDoctor: z.boolean().optional(),
});

export async function generateAiSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await generateFreshAiSummary(aiSummaryGenerationSchema.parse(req.body));
    return sendSuccess(res, "AI summary generated successfully", data, 201);
  } catch (error) {
    return next(error);
  }
}

export async function getPatientAiSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await getLatestPatientAiSummary(req.params.id);
    return sendSuccess(res, "Latest patient AI summary fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function updateAiSummaryDoctorFeedbackHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await updateAiSummaryDoctorFeedback(req.params.id, doctorFeedbackSchema.parse(req.body));
    return sendSuccess(res, "Doctor feedback saved successfully", data);
  } catch (error) {
    return next(error);
  }
}
