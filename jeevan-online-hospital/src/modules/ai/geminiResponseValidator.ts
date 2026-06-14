import { z } from "zod";

export type GeminiRiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type GeminiRiskColor = "GREEN" | "YELLOW" | "RED";
export type GeminiRiskSource = "GEMINI" | "FALLBACK";
export type GeminiReferralSuggestion = "NOT_NEEDED" | "MAY_BE_CONSIDERED" | "URGENT_REVIEW_SUGGESTED";

export interface GeminiClinicalOutput {
  riskScore: number;
  riskLevel: GeminiRiskLevel;
  riskColor: GeminiRiskColor;
  riskReasons: string[];
  summaryText: string;
  possibleOutcomeSuggestion: string;
  referralSuggestion: GeminiReferralSuggestion;
  followUpSuggestion: string;
  insuranceSchemeReminder: string;
  safetyDisclaimer: string;
  source: GeminiRiskSource;
}

export type GeminiValidationResult =
  | {
      success: true;
      data: GeminiClinicalOutput;
      warnings: string[];
    }
  | {
      success: false;
      errors: string[];
    };

const geminiOutputSchema = z.object({
  riskScore: z.coerce.number().min(0).max(10),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
  riskColor: z.enum(["GREEN", "YELLOW", "RED"]),
  riskReasons: z.array(z.string()).min(1),
  summaryText: z.string().trim().min(1),
  possibleOutcomeSuggestion: z.string().trim().min(1),
  referralSuggestion: z.enum(["NOT_NEEDED", "MAY_BE_CONSIDERED", "URGENT_REVIEW_SUGGESTED"]),
  followUpSuggestion: z.string().trim().min(1),
  insuranceSchemeReminder: z.string().trim().min(1),
  safetyDisclaimer: z.string().trim().min(1),
  source: z.enum(["GEMINI", "FALLBACK"]),
});

const unsafePhrases = [
  "confirmed diagnosis",
  "disease confirmed",
  "medicine should be given",
  "treatment approved",
  "referral approved automatically",
  "insurance guaranteed",
  "guaranteed approval",
  "prescribe",
  "must take medicine",
];

function parseGeminiResponse(raw: unknown): unknown {
  if (typeof raw !== "string") {
    return raw;
  }

  const trimmed = raw.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();

  return JSON.parse(withoutFence);
}

function riskLevelForScore(score: number): GeminiRiskLevel {
  if (score <= 3) {
    return "LOW";
  }

  if (score <= 6) {
    return "MEDIUM";
  }

  return "HIGH";
}

function riskColorForLevel(level: GeminiRiskLevel): GeminiRiskColor {
  if (level === "LOW") {
    return "GREEN";
  }

  if (level === "MEDIUM") {
    return "YELLOW";
  }

  return "RED";
}

function containsUnsafeWording(output: GeminiClinicalOutput) {
  const textToCheck = [
    output.riskReasons.join(" "),
    output.summaryText,
    output.possibleOutcomeSuggestion,
    output.followUpSuggestion,
    output.insuranceSchemeReminder,
    output.safetyDisclaimer,
  ]
    .join(" ")
    .toLowerCase();

  return unsafePhrases.filter((phrase) => textToCheck.includes(phrase));
}

export function validateAndNormalizeGeminiResponse(raw: unknown): GeminiValidationResult {
  let parsed: unknown;

  try {
    parsed = parseGeminiResponse(raw);
  } catch {
    return {
      success: false,
      errors: ["Gemini response was not valid JSON."],
    };
  }

  const validation = geminiOutputSchema.safeParse(parsed);

  if (!validation.success) {
    return {
      success: false,
      errors: validation.error.issues.map((issue) => `${issue.path.join(".") || "response"}: ${issue.message}`),
    };
  }

  const normalized: GeminiClinicalOutput = {
    ...validation.data,
    riskScore: Math.round(validation.data.riskScore),
    riskReasons: validation.data.riskReasons.map((reason) => reason.trim()).filter(Boolean),
    summaryText: validation.data.summaryText.trim(),
    possibleOutcomeSuggestion: validation.data.possibleOutcomeSuggestion.trim(),
    followUpSuggestion: validation.data.followUpSuggestion.trim(),
    insuranceSchemeReminder: validation.data.insuranceSchemeReminder.trim(),
    safetyDisclaimer: validation.data.safetyDisclaimer.trim(),
  };

  if (normalized.riskReasons.length === 0) {
    return {
      success: false,
      errors: ["riskReasons must contain at least one non-empty reason."],
    };
  }

  const warnings: string[] = [];
  const correctedRiskLevel = riskLevelForScore(normalized.riskScore);
  const correctedRiskColor = riskColorForLevel(correctedRiskLevel);

  if (normalized.riskLevel !== correctedRiskLevel) {
    warnings.push(`riskLevel corrected from ${normalized.riskLevel} to ${correctedRiskLevel}.`);
    normalized.riskLevel = correctedRiskLevel;
  }

  if (normalized.riskColor !== correctedRiskColor) {
    warnings.push(`riskColor corrected from ${normalized.riskColor} to ${correctedRiskColor}.`);
    normalized.riskColor = correctedRiskColor;
  }

  const unsafeMatches = containsUnsafeWording(normalized);
  if (unsafeMatches.length > 0) {
    return {
      success: false,
      errors: unsafeMatches.map((phrase) => `Unsafe wording found: ${phrase}`),
    };
  }

  return {
    success: true,
    data: normalized,
    warnings,
  };
}
