import { Router } from "express";
import { z } from "zod";
import {
  buildFollowUpSuggestionPrompt,
  buildOutcomeSuggestionPrompt,
  buildPatientSummaryPrompt,
  buildReferralSuggestionPrompt,
  buildRiskReasoningPrompt,
  callGemini,
} from "../../lib/genai";

const router = Router();

const aiRequestSchema = z.object({
  patientSummary: z.string().optional(),
  visitDetails: z.string().optional(),
  additionalContext: z.string().optional(),
});

router.post("/risk-score", async (req, res, next) => {
  try {
    const input = aiRequestSchema.parse(req.body);
    const answer = await callGemini(buildRiskReasoningPrompt(input));
    res.json({ success: true, data: answer });
  } catch (error) {
    next(error);
  }
});

router.post("/summary", async (req, res, next) => {
  try {
    const input = aiRequestSchema.parse(req.body);
    const answer = await callGemini(buildPatientSummaryPrompt(input));
    res.json({ success: true, data: answer });
  } catch (error) {
    next(error);
  }
});

router.post("/possible-outcomes", async (req, res, next) => {
  try {
    const input = aiRequestSchema.parse(req.body);
    const answer = await callGemini(buildOutcomeSuggestionPrompt(input));
    res.json({ success: true, data: answer });
  } catch (error) {
    next(error);
  }
});

router.post("/referral-suggestion", async (req, res, next) => {
  try {
    const input = aiRequestSchema.parse(req.body);
    const answer = await callGemini(buildReferralSuggestionPrompt(input));
    res.json({ success: true, data: answer });
  } catch (error) {
    next(error);
  }
});

router.post("/follow-up-suggestion", async (req, res, next) => {
  try {
    const input = aiRequestSchema.parse(req.body);
    const answer = await callGemini(buildFollowUpSuggestionPrompt(input));
    res.json({ success: true, data: answer });
  } catch (error) {
    next(error);
  }
});

export { router as aiRouter };
