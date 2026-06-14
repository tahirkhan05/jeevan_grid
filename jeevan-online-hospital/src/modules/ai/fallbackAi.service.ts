import { GeminiClinicalPromptInput } from "./geminiPromptBuilder";
import { GeminiClinicalOutput, GeminiRiskColor, GeminiRiskLevel } from "./geminiResponseValidator";

const dangerSymptoms = [
  "chest pain",
  "severe headache",
  "blurred vision",
  "unconscious",
  "convulsion",
  "seizure",
  "severe bleeding",
  "breathlessness",
  "difficulty breathing",
  "fast breathing",
  "blue lips",
  "confusion",
  "danger sign",
  "reduced fetal movement",
  "high fever",
];

const priorityCategories = [
  "PREGNANCY",
  "MATERNAL_EMERGENCY",
  "CHILD_PNEUMONIA",
  "NEWBORN_DANGER_SIGNS",
  "DENGUE_MALARIA_FEVER",
];

function clampRiskScore(score: number) {
  return Math.max(0, Math.min(10, score));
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

function hasDangerSymptom(symptoms: string[]) {
  const normalizedSymptoms = symptoms.map((symptom) => symptom.toLowerCase());
  return dangerSymptoms.some((dangerSymptom) =>
    normalizedSymptoms.some((symptom) => symptom.includes(dangerSymptom)),
  );
}

function abnormalVitalReasons(input: GeminiClinicalPromptInput) {
  const vitals = input.vitals;
  const reasons: string[] = [];

  if (!vitals) {
    return reasons;
  }

  if (typeof vitals.spo2 === "number" && vitals.spo2 < 94) {
    reasons.push("Low oxygen saturation entered by health worker");
  }

  if (typeof vitals.temperature === "number" && vitals.temperature >= 38) {
    reasons.push("Fever-range temperature entered by health worker");
  }

  if (typeof vitals.systolicBp === "number" && vitals.systolicBp >= 140) {
    reasons.push("Elevated systolic blood pressure entered by health worker");
  }

  if (typeof vitals.diastolicBp === "number" && vitals.diastolicBp >= 90) {
    reasons.push("Elevated diastolic blood pressure entered by health worker");
  }

  if (typeof vitals.pulse === "number" && (vitals.pulse < 50 || vitals.pulse > 120)) {
    reasons.push("Abnormal pulse entered by health worker");
  }

  if (typeof vitals.respiratoryRate === "number" && vitals.respiratoryRate > 30) {
    reasons.push("Raised respiratory rate entered by health worker");
  }

  if (typeof vitals.glucose === "number" && (vitals.glucose < 70 || vitals.glucose > 250)) {
    reasons.push("Abnormal glucose value entered by health worker");
  }

  if (typeof vitals.muac === "number" && vitals.muac > 0 && vitals.muac < 12.5) {
    reasons.push("Low MUAC entered by health worker");
  }

  return reasons;
}

export function generateFallbackClinicalAiAssessment(input: GeminiClinicalPromptInput): GeminiClinicalOutput {
  const riskReasons: string[] = [];
  let riskScore = 1;

  if (hasDangerSymptom(input.symptoms)) {
    riskScore += 4;
    riskReasons.push("Danger symptom entered by health worker");
  }

  const vitalReasons = abnormalVitalReasons(input);
  if (vitalReasons.length > 0) {
    riskScore += Math.min(4, vitalReasons.length * 2);
    riskReasons.push(...vitalReasons);
  }

  if (input.missedFollowUp) {
    riskScore += 2;
    riskReasons.push("Missed follow-up reported");
  }

  if (input.worseningCondition) {
    riskScore += 2;
    riskReasons.push("Worsening condition reported");
  }

  if (priorityCategories.includes(input.conditionCategory)) {
    riskScore += 1;
    riskReasons.push("Pregnancy, child, newborn, fever, or emergency category increases review priority");
  }

  const finalScore = clampRiskScore(riskScore);
  const riskLevel = riskLevelForScore(finalScore);
  const riskColor = riskColorForLevel(riskLevel);
  const referralSuggestion = riskLevel === "HIGH" ? "URGENT_REVIEW_SUGGESTED" : riskLevel === "MEDIUM" ? "MAY_BE_CONSIDERED" : "NOT_NEEDED";

  return {
    riskScore: finalScore,
    riskLevel,
    riskColor,
    riskReasons: riskReasons.length > 0 ? riskReasons : ["No major danger signs were detected by local fallback rules"],
    summaryText:
      "Local fallback reviewed the entered age, gender, condition category, symptoms, visit notes, vitals, and scheme status. This is not a diagnosis.",
    possibleOutcomeSuggestion:
      "Possible risk interpretation is limited because the AI service is unavailable. Further assessment suggested by the care team.",
    referralSuggestion,
    followUpSuggestion:
      riskLevel === "HIGH"
        ? "Urgent review suggested. Follow-up recommended as soon as possible by a qualified clinician."
        : "Follow-up recommended based on local workflow and clinician availability.",
    insuranceSchemeReminder:
      "Check insurance or scheme eligibility status if relevant. This does not guarantee insurance or scheme approval.",
    safetyDisclaimer: "AI service unavailable. This is a local safety fallback and requires doctor review.",
    source: "FALLBACK",
  };
}
