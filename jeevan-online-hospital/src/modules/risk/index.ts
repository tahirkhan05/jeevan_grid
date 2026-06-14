import { Router } from "express";
import { z } from "zod";
import { buildRiskReasoningPrompt, callGemini } from "../../lib/genai";

const router = Router();

const riskSchema = z.object({
  patientSummary: z.string().optional(),
  visitDetails: z.string().optional(),
  additionalContext: z.string().optional(),
});

router.post("/estimate", async (req, res, next) => {
  try {
    const input = riskSchema.parse(req.body);
    const answer = await callGemini(buildRiskReasoningPrompt(input));
    res.json({ success: true, data: answer });
  } catch (error) {
    next(error);
  }
});

export { router as riskRouter };
