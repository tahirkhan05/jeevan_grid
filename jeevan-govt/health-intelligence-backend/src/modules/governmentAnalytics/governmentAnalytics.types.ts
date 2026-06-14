import type { ReadinessStatus } from "@prisma/client";

export type HeatmapLayer =
  | "disease-risk"
  | "outbreak"
  | "maternal-child"
  | "medicine-shortage"
  | "readiness";

export type ReadinessScoreInput = {
  diseasePressure: number;
  medicineShortage: number;
  ambulancePressure: number;
  doctorShortage: number;
};

export type HeatmapPoint = {
  villageId?: string;
  phcId?: string;
  villageName?: string;
  district?: string;
  state?: string;
  latitude: number;
  longitude: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  readinessScore?: number;
  status?: ReadinessStatus;
  summary: string;
  suggestedAction: string;
};

export type GeminiReadinessInput = {
  demoMode: boolean;
  areaName: string;
  timeWindow: string;
  healthCallSummary: {
    feverCalls: number;
    diabetesCalls: number;
    hypertensionCalls: number;
    maternalRiskCalls: number;
    malnutritionCalls: number;
    respiratoryCalls: number;
    emergencyCalls: number;
  };
  resourceSummary: {
    orsStock: number;
    predictedOrsDemand: number;
    paracetamolStock: number;
    predictedParacetamolDemand: number;
    availableAmbulances: number;
    availableDoctors: number;
    nearestGynecologistKm: number;
  };
};

export type GeminiReadinessRecommendation = {
  readinessScore: number;
  status: "STABLE" | "WATCH" | "HIGH_RISK" | "CRITICAL";
  diseasePressure: "LOW" | "MEDIUM" | "HIGH";
  medicineAvailability: "LOW" | "MEDIUM" | "HIGH";
  ambulanceAvailability: "STRONG" | "ADEQUATE" | "WEAK";
  doctorAvailability: "ADEQUATE" | "LIMITED" | "CRITICAL";
  summary: string;
  reason: string;
  predictedImpact: string;
  suggestedAction: string;
  timeline: string;
  responsibleUnit: string;
  source?: "gemini" | "fallback";
};

export const READINESS_EXPLANATION =
  "Higher readiness score means higher risk and lower healthcare readiness.";

export const DEMO_DISCLAIMER =
  "Demo Mode Active - All data shown is mock data created for hackathon demonstration.";

export const DEMO_PATIENT_WARNING = "These are fake demo patient records.";
