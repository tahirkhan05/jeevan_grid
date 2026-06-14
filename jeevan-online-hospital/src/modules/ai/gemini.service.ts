import { GoogleGenAI } from "@google/genai";
import { buildGeminiClinicalPrompt, GeminiClinicalPromptInput } from "./geminiPromptBuilder";
import { generateFallbackClinicalAiAssessment } from "./fallbackAi.service";
import { GeminiClinicalOutput, validateAndNormalizeGeminiResponse } from "./geminiResponseValidator";

const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";

export interface ClinicalAiAssessmentResult {
  assessment: GeminiClinicalOutput;
  usedFallback: boolean;
  fallbackReason?: string;
  validationWarnings?: string[];
}

function getGeminiModel() {
  return process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
}

function getGeminiApiKey() {
  return process.env.GEMINI_API_KEY || "";
}

function isFallbackEnabled() {
  return String(process.env.GEMINI_ENABLE_FALLBACK ?? "true").toLowerCase() === "true";
}

async function requestGeminiAssessment(prompt: string, retryInstruction?: string) {
  const apiKey = getGeminiApiKey();
  const client = new GoogleGenAI({ apiKey });
  const contents = retryInstruction ? `${prompt}\n\n${retryInstruction}` : prompt;

  const response = await client.models.generateContent({
    model: getGeminiModel(),
    contents,
    config: {
      temperature: 0.1,
      maxOutputTokens: 3000,
      responseMimeType: "application/json",
    },
  });

  return response.text || "";
}

function fallback(input: GeminiClinicalPromptInput, fallbackReason: string): ClinicalAiAssessmentResult {
  if (!isFallbackEnabled()) {
    throw new Error(fallbackReason);
  }

  return {
    assessment: generateFallbackClinicalAiAssessment(input),
    usedFallback: true,
    fallbackReason,
  };
}

export async function generateClinicalAiAssessment(
  input: GeminiClinicalPromptInput,
): Promise<ClinicalAiAssessmentResult> {
  if (!getGeminiApiKey()) {
    return fallback(input, "GEMINI_API_KEY is missing.");
  }

  const prompt = buildGeminiClinicalPrompt(input);
  let lastValidationErrors: string[] = [];

  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const retryInstruction =
        attempt === 2
          ? `Your previous response was invalid. Return only valid JSON matching the requested object shape. Validation errors: ${lastValidationErrors.join("; ")}`
          : undefined;

      const rawResponse = await requestGeminiAssessment(prompt, retryInstruction);
      const validation = validateAndNormalizeGeminiResponse(rawResponse);

      if (validation.success) {
        return {
          assessment: {
            ...validation.data,
            source: "GEMINI",
          },
          usedFallback: false,
          validationWarnings: validation.warnings,
        };
      }

      lastValidationErrors = validation.errors;
    } catch (error) {
      lastValidationErrors = [error instanceof Error ? error.message : "Gemini API request failed."];
    }
  }

  return fallback(
    input,
    `Gemini failed or returned invalid, incomplete, or unsafe output. ${lastValidationErrors.join("; ")}`,
  );
}
