import { GoogleGenAI } from "@google/genai";
import { config } from "../config";

export interface ClinicalAiInput {
  patientSummary?: string;
  visitDetails?: string;
  additionalContext?: string;
}

export interface ClinicalAiResponse {
  text: string;
  fallbackUsed: boolean;
}

function createGeminiClient() {
  if (!config.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  return new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
}

export async function callGemini(prompt: string): Promise<ClinicalAiResponse> {
  if (!config.GEMINI_API_KEY) {
    if (config.GEMINI_ENABLE_FALLBACK) {
      return {
        text: "Gemini is not configured. Add GEMINI_API_KEY to enable live AI output.",
        fallbackUsed: true,
      };
    }

    throw new Error("GEMINI_API_KEY is not configured.");
  }

  try {
    const client = createGeminiClient();
    const response = await client.models.generateContent({
      model: config.GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.2,
        maxOutputTokens: 768,
      },
    });

    return { text: response.text || "", fallbackUsed: false };
  } catch (error) {
    if (config.GEMINI_ENABLE_FALLBACK) {
      console.warn("Gemini request failed, fallback enabled.", error);
      return {
        text: "Gemini request failed. Fallback is enabled, so no live AI output was returned.",
        fallbackUsed: true,
      };
    }
    throw error;
  }
}

function clinicalContext(input: ClinicalAiInput) {
  return [
    `Patient summary: ${input.patientSummary || "N/A"}`,
    `Visit details: ${input.visitDetails || "N/A"}`,
    `Additional context: ${input.additionalContext || "N/A"}`,
  ].join("\n");
}

export function buildRiskReasoningPrompt(input: ClinicalAiInput) {
  return `You are assisting a hospital care team. Review the clinical context and return a concise JSON-like response with: riskScore from 1 to 10, reasoning, possibleOutcomes, referralSuggestion, and followUpSuggestion.\n\n${clinicalContext(input)}`;
}

export function buildPatientSummaryPrompt(input: ClinicalAiInput) {
  return `Create a concise patient summary for a clinician using the details below. Include important symptoms, risks, and next-step considerations.\n\n${clinicalContext(input)}`;
}

export function buildOutcomeSuggestionPrompt(input: ClinicalAiInput) {
  return `Suggest possible near-term patient outcomes based on this context. Keep it practical and include uncertainty where appropriate.\n\n${clinicalContext(input)}`;
}

export function buildReferralSuggestionPrompt(input: ClinicalAiInput) {
  return `Suggest whether this patient may need referral, which specialty or service may be appropriate, and why.\n\n${clinicalContext(input)}`;
}

export function buildFollowUpSuggestionPrompt(input: ClinicalAiInput) {
  return `Suggest a follow-up plan for this patient, including timing, warning signs, and care-team actions.\n\n${clinicalContext(input)}`;
}
