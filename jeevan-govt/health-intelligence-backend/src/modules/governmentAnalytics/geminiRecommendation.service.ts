import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import { env } from "../../config/env";
import type {
  GeminiReadinessInput,
  GeminiReadinessRecommendation
} from "./governmentAnalytics.types";

const recommendationSchema = z.object({
  readinessScore: z.number().int().min(0).max(100),
  status: z.enum(["STABLE", "WATCH", "HIGH_RISK", "CRITICAL"]),
  diseasePressure: z.enum(["LOW", "MEDIUM", "HIGH"]),
  medicineAvailability: z.enum(["LOW", "MEDIUM", "HIGH"]),
  ambulanceAvailability: z.enum(["STRONG", "ADEQUATE", "WEAK"]),
  doctorAvailability: z.enum(["ADEQUATE", "LIMITED", "CRITICAL"]),
  summary: z.string().min(1),
  reason: z.string().min(1),
  predictedImpact: z.string().min(1),
  suggestedAction: z.string().min(1),
  timeline: z.string().min(1),
  responsibleUnit: z.string().min(1)
});

export const geminiReadinessInputSchema = z.object({
  demoMode: z.boolean(),
  areaName: z.string().min(1),
  timeWindow: z.string().min(1),
  healthCallSummary: z.object({
    feverCalls: z.number().int().min(0),
    diabetesCalls: z.number().int().min(0),
    hypertensionCalls: z.number().int().min(0),
    maternalRiskCalls: z.number().int().min(0),
    malnutritionCalls: z.number().int().min(0),
    respiratoryCalls: z.number().int().min(0),
    emergencyCalls: z.number().int().min(0)
  }),
  resourceSummary: z.object({
    orsStock: z.number().int().min(0),
    predictedOrsDemand: z.number().int().min(0),
    paracetamolStock: z.number().int().min(0),
    predictedParacetamolDemand: z.number().int().min(0),
    availableAmbulances: z.number().int().min(0),
    availableDoctors: z.number().int().min(0),
    nearestGynecologistKm: z.number().min(0)
  })
});

const fallbackRecommendation: GeminiReadinessRecommendation = {
  readinessScore: 84,
  status: "CRITICAL",
  diseasePressure: "HIGH",
  medicineAvailability: "LOW",
  ambulanceAvailability: "WEAK",
  doctorAvailability: "LIMITED",
  summary: "Village A Cluster shows rising fever calls with weak medicine and ambulance readiness.",
  reason:
    "Fever calls and emergency calls are high while ORS/paracetamol stock and ambulance coverage are limited.",
  predictedImpact:
    "The PHC may face medicine shortage and emergency transport delays within 72 hours.",
  suggestedAction:
    "Move ORS/paracetamol stock, assign one ambulance, and schedule doctor camp within 48 hours.",
  timeline: "Within 48 hours",
  responsibleUnit: "District Health Officer and PHC Medical Officer",
  source: "fallback"
};

const buildPrompt = (input: GeminiReadinessInput) => `
Act as a public health planning assistant.

This is mock demo data for a hackathon backend.
Do not diagnose patients.
Use only aggregated area-level data.
Do not infer or request patient names, phone numbers, Aadhaar numbers, exact addresses, or medical records.
Return only valid JSON.
No markdown.
No extra text.
Return strict JSON only, with no markdown fences, comments, or explanatory text.

Analyze this aggregated readiness input:
${JSON.stringify(input, null, 2)}

Return JSON with exactly these fields:
{
  "readinessScore": 84,
  "status": "CRITICAL",
  "diseasePressure": "HIGH",
  "medicineAvailability": "LOW",
  "ambulanceAvailability": "WEAK",
  "doctorAvailability": "LIMITED",
  "summary": "Village A Cluster shows rising fever calls with weak medicine and ambulance readiness.",
  "reason": "Fever calls and emergency calls are high while ORS/paracetamol stock and ambulance coverage are limited.",
  "predictedImpact": "The PHC may face medicine shortage and emergency transport delays within 72 hours.",
  "suggestedAction": "Move ORS/paracetamol stock, assign one ambulance, and schedule doctor camp within 48 hours.",
  "timeline": "Within 48 hours",
  "responsibleUnit": "District Health Officer and PHC Medical Officer"
}
`;

const getFallbackRecommendation = () => fallbackRecommendation;

const analyzeReadiness = async (
  input: GeminiReadinessInput
): Promise<GeminiReadinessRecommendation> => {
  if (!env.GEMINI_API_KEY) {
    return getFallbackRecommendation();
  }

  try {
    console.log("Calling Gemini recommendation service...");
    const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.2
      }
    });
    const result = await model.generateContent(buildPrompt(input));
    const text = result.response.text();
    const parsed = JSON.parse(text.trim());
    const recommendation = recommendationSchema.parse(parsed);

    return {
      ...recommendation,
      source: "gemini"
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Gemini failed, using fallback:", message);
    return getFallbackRecommendation();
  }
};

export const geminiRecommendationService = {
  analyzeReadiness,
  getFallbackRecommendation
};
