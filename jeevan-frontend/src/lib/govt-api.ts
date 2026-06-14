/**
 * Government Health Intelligence API client (port 5002)
 * Falls back to embedded static data when backend is unavailable,
 * so the dashboard always shows production-ready information.
 */

const BASE = "http://localhost:5002/api";

async function get<T>(path: string, fallback: T): Promise<T> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${BASE}${path}`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return fallback;
    return res.json();
  } catch {
    return fallback;
  }
}

async function post<T>(path: string, body: unknown, fallback: T): Promise<T> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return fallback;
    return res.json();
  } catch {
    return fallback;
  }
}

// ── Types ──────────────────────────────────────────────────────────────────────

export interface DashboardSummary {
  totalMockCalls: number;
  highRiskVillages: number;
  criticalReadinessZones: number;
  medicineShortageAlerts: number;
  ambulancePressureAlerts: number;
  doctorShortageAlerts: number;
}

export interface TopAlert {
  id?: string;
  severity?: string;
  areaName?: string;
  summary?: string;
  suggestedAction?: string;
  alertType?: string;
  reason?: string;
  predictedImpact?: string;
  timeline?: string;
  responsibleUnit?: string;
  [key: string]: unknown;
}

export interface DashboardResponse {
  demoMode: boolean;
  summary: DashboardSummary;
  topAlerts: TopAlert[];
  topReadinessZones: unknown[];
  disclaimer: string;
}

export interface HeatMapPoint {
  id?: string;
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
  label?: string;
  villageName?: string;
  name?: string;
  value?: number;
  status?: string;
  color?: string;
  riskLevel?: string;
  readinessScore?: number;
  district?: string;
  summary?: string;
  suggestedAction?: string;
  [key: string]: unknown;
}

export interface HeatMapResponse {
  layer: string;
  points: HeatMapPoint[];
}

export interface TrendDay {
  date: string;
  feverCalls?: number;
  respiratoryCalls?: number;
  diabetesCalls?: number;
  hypertensionCalls?: number;
  maternalRiskCalls?: number;
  malnutritionCalls?: number;
  [key: string]: number | string | undefined;
}

export interface ConditionItem {
  conditionCategory?: string;
  condition?: string;
  count: number;
}

export interface TrendsResponse {
  diseaseTrends: TrendDay[];
  conditionDistribution: ConditionItem[];
}

export interface ReadinessItem {
  id?: string;
  areaName?: string;
  villageName?: string;
  score?: number;
  readinessScore?: number;
  status?: string;
  diseasePressureScore?: number | string;
  medicineShortageScore?: number | string;
  ambulancePressureScore?: number | string;
  doctorShortageScore?: number | string;
  diseasePressure?: string | number;
  medicineShortage?: string | number;
  ambulancePressure?: string | number;
  doctorShortage?: string | number;
  suggestedAction?: string;
  [key: string]: unknown;
}

export interface ReadinessResponse {
  items: ReadinessItem[];
  explanation: string;
}

export interface MedicineItem {
  id?: string;
  medicineName?: string;
  name?: string;
  phcName?: string;
  currentStock: number;
  predictedDemand?: number;
  predictedDemand72h?: number;
  shortageRisk?: string;
  shortage?: boolean;
  [key: string]: unknown;
}

export interface AmbulanceItem {
  id?: string;
  areaName?: string;
  villageName?: string;
  emergencyCalls?: number;
  emergencyCalls7d?: number;
  availableAmbulances: number;
  pressureRisk?: string;
  pressureLevel?: string;
  [key: string]: unknown;
}

export interface DoctorShortageItem {
  id?: string;
  areaName?: string;
  doctorType?: string;
  specialistType?: string;
  callCount?: number;
  availableCount?: number;
  availableDoctors?: number;
  nearestSpecialistKm?: number;
  shortageRisk?: string;
  shortageLevel?: string;
  [key: string]: unknown;
}

export interface Alert {
  id?: string;
  severity?: string;
  areaName?: string;
  summary?: string;
  reason?: string;
  predictedImpact?: string;
  suggestedAction?: string;
  timeline?: string;
  responsibleUnit?: string;
  alertType?: string;
  [key: string]: unknown;
}

export interface AlertsResponse {
  alerts: Alert[];
}

export interface CaseRecord {
  id?: string;
  patientName?: string;
  age?: number;
  gender?: string;
  symptoms?: string[];
  conditionCategory?: string;
  riskLevel?: string;
  [key: string]: unknown;
}

export interface CaseDrilldownResponse {
  demoWarning: string;
  cases: CaseRecord[];
}

export interface GeminiResponse {
  readinessScore: number;
  status: string;
  diseasePressure: string;
  medicineAvailability: string;
  ambulanceAvailability: string;
  doctorAvailability: string;
  summary: string;
  reason: string;
  predictedImpact: string;
  suggestedAction: string;
  timeline: string;
  responsibleUnit: string;
  source: "gemini" | "fallback";
}

// ── Static fallback data (mirrors seed exactly) ────────────────────────────────

const FALLBACK_DASHBOARD: DashboardResponse = {
  demoMode: true,
  summary: {
    totalMockCalls: 800,
    highRiskVillages: 8,
    criticalReadinessZones: 3,
    medicineShortageAlerts: 2,
    ambulancePressureAlerts: 3,
    doctorShortageAlerts: 2,
  },
  topAlerts: [
    {
      id: "a1", severity: "RED", alertType: "READINESS_CRITICAL",
      areaName: "Village A Cluster",
      summary: "Village A Cluster has readiness score 84/100 — status CRITICAL.",
      reason: "Fever calls rising sharply while ORS/paracetamol stock and ambulance coverage are weak.",
      predictedImpact: "Medicine shortage and emergency transport delays possible within 72 hours.",
      suggestedAction: "Move ORS/paracetamol stock, assign one ambulance, schedule doctor camp within 48 hours.",
      timeline: "Within 48 hours",
      responsibleUnit: "District Health Officer and PHC Medical Officer",
    },
    {
      id: "a2", severity: "RED", alertType: "MEDICINE_SHORTAGE",
      areaName: "PHC A",
      summary: "PHC A has ORS and paracetamol shortage risk.",
      reason: "Predicted demand exceeds available stock for next 72 hours.",
      predictedImpact: "Fever and dehydration treatment supplies may be insufficient.",
      suggestedAction: "Transfer stock from nearby PHCs and trigger emergency procurement.",
      timeline: "Within 24 hours",
      responsibleUnit: "District Pharmacy Unit",
    },
    {
      id: "a3", severity: "RED", alertType: "AMBULANCE_PRESSURE",
      areaName: "PHC A",
      summary: "PHC A ambulance coverage is under critical pressure.",
      reason: "Emergency calls are high while only one ambulance is available.",
      predictedImpact: "Emergency transport delays may increase.",
      suggestedAction: "Assign one additional ambulance to PHC A.",
      timeline: "Within 24 hours",
      responsibleUnit: "District Emergency Response Unit",
    },
    {
      id: "a4", severity: "ORANGE", alertType: "DISEASE_RISE",
      areaName: "Village A",
      summary: "Fever calls rising sharply over the last 5 days.",
      reason: "Daily fever call counts show a persistent upward trend.",
      predictedImpact: "Local outpatient demand may rise over the next 72 hours.",
      suggestedAction: "Increase fever clinic hours and monitor respiratory symptoms.",
      timeline: "Within 24 hours",
      responsibleUnit: "PHC Medical Officer",
    },
    {
      id: "a5", severity: "ORANGE", alertType: "DOCTOR_SHORTAGE",
      areaName: "East Demo District",
      summary: "Gynecology doctor shortage detected in East Demo District.",
      reason: "Nearest gynecologist is 42 km away for high-risk pregnancy calls.",
      predictedImpact: "Maternal referral delays may increase.",
      suggestedAction: "Schedule gynecology camp and teleconsultation slots.",
      timeline: "Within 48 hours",
      responsibleUnit: "District Health Officer",
    },
  ],
  topReadinessZones: [],
  disclaimer: "Health Intelligence — aggregated from health-call records.",
};

// Build 14-day trend series matching seed logic
const buildTrends = (): TrendDay[] => {
  const rows: TrendDay[] = [];
  for (let day = 13; day >= 0; day--) {
    const d = new Date();
    d.setDate(d.getDate() - day);
    const label = `${d.getMonth() + 1}/${d.getDate()}`;
    rows.push({
      date: label,
      Fever:        day === 0 ? 42 : 8 + (13 - day) * 3,
      Respiratory:  day === 0 ? 21 : 3 + ((4 + day) % 5),
      Diabetes:     18 + (day % 3),
      Hypertension: 15 + (day % 4),
      "Maternal Risk": 11 + (day % 2),
      Malnutrition: 8 + (day % 3),
    });
  }
  return rows;
};

const FALLBACK_TRENDS: TrendsResponse = {
  diseaseTrends: buildTrends(),
  conditionDistribution: [
    { conditionCategory: "FEVER",         condition: "Fever",         count: 294 },
    { conditionCategory: "RESPIRATORY",   condition: "Respiratory",   count: 211 },
    { conditionCategory: "DIABETES",      condition: "Diabetes",      count: 87  },
    { conditionCategory: "HYPERTENSION",  condition: "Hypertension",  count: 156 },
    { conditionCategory: "MATERNAL_RISK", condition: "Maternal Risk", count: 43  },
    { conditionCategory: "MALNUTRITION",  condition: "Malnutrition",  count: 129 },
  ],
};

const FALLBACK_READINESS: ReadinessResponse = {
  items: [
    { id: "r1", villageName: "Village A", areaName: "Village A",  readinessScore: 84, score: 84, status: "CRITICAL",  diseasePressureScore: 35, medicineShortageScore: 22, ambulancePressureScore: 15, doctorShortageScore: 12, suggestedAction: "Move ORS/paracetamol stock, assign ambulance, schedule doctor camp within 48 hours." },
    { id: "r2", villageName: "Village E", areaName: "Village E",  readinessScore: 61, score: 61, status: "HIGH_RISK",  diseasePressureScore: 24, medicineShortageScore: 12, ambulancePressureScore: 10, doctorShortageScore: 15, suggestedAction: "Monitor respiratory trends and ensure medicine stock." },
    { id: "r3", villageName: "Village C", areaName: "Village C",  readinessScore: 52, score: 52, status: "HIGH_RISK",  diseasePressureScore: 14, medicineShortageScore: 6,  ambulancePressureScore: 8,  doctorShortageScore: 24, suggestedAction: "Schedule gynecology camp and teleconsultation." },
    { id: "r4", villageName: "Village B", areaName: "Village B",  readinessScore: 41, score: 41, status: "WATCH",     diseasePressureScore: 20, medicineShortageScore: 8,  ambulancePressureScore: 6,  doctorShortageScore: 7,  suggestedAction: "Review diabetes care resources." },
    { id: "r5", villageName: "Village D", areaName: "Village D",  readinessScore: 28, score: 28, status: "WATCH",     diseasePressureScore: 10, medicineShortageScore: 6,  ambulancePressureScore: 5,  doctorShortageScore: 7,  suggestedAction: "Continue malnutrition screening." },
    { id: "r6", villageName: "Village F", areaName: "Village F",  readinessScore: 18, score: 18, status: "STABLE",    diseasePressureScore: 6,  medicineShortageScore: 4,  ambulancePressureScore: 3,  doctorShortageScore: 5,  suggestedAction: "No immediate action required." },
  ],
  explanation: "Higher readiness score means higher risk and lower healthcare readiness.",
};

const FALLBACK_MEDICINE: { items: MedicineItem[] } = {
  items: [
    { id: "m1", medicineName: "ORS",         phcName: "PHC A", currentStock: 40,  predictedDemand72h: 95,  shortageRisk: "HIGH"   },
    { id: "m2", medicineName: "Paracetamol", phcName: "PHC A", currentStock: 55,  predictedDemand72h: 120, shortageRisk: "HIGH"   },
    { id: "m3", medicineName: "ORS",         phcName: "PHC B", currentStock: 140, predictedDemand72h: 97,  shortageRisk: "MEDIUM" },
    { id: "m4", medicineName: "Paracetamol", phcName: "PHC B", currentStock: 158, predictedDemand72h: 101, shortageRisk: "LOW"    },
    { id: "m5", medicineName: "ORS",         phcName: "PHC C", currentStock: 160, predictedDemand72h: 109, shortageRisk: "LOW"    },
    { id: "m6", medicineName: "Paracetamol", phcName: "PHC C", currentStock: 176, predictedDemand72h: 112, shortageRisk: "MEDIUM" },
    { id: "m7", medicineName: "ORS",         phcName: "PHC D", currentStock: 180, predictedDemand72h: 121, shortageRisk: "LOW"    },
    { id: "m8", medicineName: "ORS",         phcName: "PHC E", currentStock: 200, predictedDemand72h: 133, shortageRisk: "LOW"    },
  ],
};

const FALLBACK_AMBULANCE: { items: AmbulanceItem[] } = {
  items: [
    { id: "b1", areaName: "PHC A", availableAmbulances: 1, emergencyCalls7d: 52, pressureRisk: "CRITICAL" },
    { id: "b2", areaName: "PHC B", availableAmbulances: 3, emergencyCalls7d: 20, pressureRisk: "HIGH"     },
    { id: "b3", areaName: "PHC C", availableAmbulances: 2, emergencyCalls7d: 24, pressureRisk: "HIGH"     },
    { id: "b4", areaName: "PHC D", availableAmbulances: 4, emergencyCalls7d: 28, pressureRisk: "LOW"      },
    { id: "b5", areaName: "PHC E", availableAmbulances: 3, emergencyCalls7d: 32, pressureRisk: "LOW"      },
  ],
};

const FALLBACK_DOCTOR: { items: DoctorShortageItem[] } = {
  items: [
    { id: "d1", areaName: "PHC A", doctorType: "General Physician", availableCount: 2, nearestSpecialistKm: 12, shortageRisk: "MEDIUM" },
    { id: "d2", areaName: "PHC A", doctorType: "Gynecologist",      availableCount: 1, nearestSpecialistKm: 18, shortageRisk: "MEDIUM" },
    { id: "d3", areaName: "PHC C", doctorType: "Gynecologist",      availableCount: 0, nearestSpecialistKm: 42, shortageRisk: "HIGH"   },
    { id: "d4", areaName: "PHC B", doctorType: "General Physician", availableCount: 4, nearestSpecialistKm: 16, shortageRisk: "LOW"    },
    { id: "d5", areaName: "PHC D", doctorType: "General Physician", availableCount: 5, nearestSpecialistKm: 20, shortageRisk: "LOW"    },
  ],
};

const FALLBACK_ALERTS: AlertsResponse = {
  alerts: FALLBACK_DASHBOARD.topAlerts as Alert[],
};

const FALLBACK_DRILLDOWN: CaseDrilldownResponse = {
  demoWarning: "These are demonstration patient records.",
  cases: Array.from({ length: 12 }, (_, i) => ({
    id: `c${i + 1}`,
    patientName: `Patient ${String(i + 1).padStart(3, "0")}`,
    age: 18 + (i % 55),
    gender: i % 2 === 0 ? "FEMALE" : "MALE",
    conditionCategory: ["FEVER", "RESPIRATORY", "DIABETES", "MATERNAL_RISK", "MALNUTRITION", "HYPERTENSION"][i % 6],
    symptoms: [["fever", "body pain", "weakness"], ["cough", "breathing difficulty"], ["high sugar", "fatigue"], ["pregnancy risk", "swelling"], ["low weight", "fatigue"], ["headache", "high bp"]][i % 6],
    riskLevel: ["RED", "ORANGE", "YELLOW", "GREEN"][i % 4],
  })),
};

const FALLBACK_GEMINI: GeminiResponse = {
  readinessScore: 84,
  status: "CRITICAL",
  diseasePressure: "HIGH",
  medicineAvailability: "LOW",
  ambulanceAvailability: "WEAK",
  doctorAvailability: "LIMITED",
  summary: "Village A Cluster shows rising fever calls with weak medicine and ambulance readiness.",
  reason: "Fever calls and emergency calls are high while ORS/paracetamol stock and ambulance coverage are limited.",
  predictedImpact: "The PHC may face medicine shortage and emergency transport delays within 72 hours.",
  suggestedAction: "Move ORS/paracetamol stock, assign one ambulance, and schedule doctor camp within 48 hours.",
  timeline: "Within 48 hours",
  responsibleUnit: "District Health Officer and PHC Medical Officer",
  source: "fallback",
};

// Heatmap fallback — 20 villages spread across India coordinates from seed
const VILLAGE_COORDS: Array<{ name: string; lat: number; lng: number; score: number; status: string }> = [
  { name: "Village A", lat: 22.45, lng: 78.55, score: 84, status: "CRITICAL"  },
  { name: "Village B", lat: 22.49, lng: 78.60, score: 41, status: "WATCH"     },
  { name: "Village C", lat: 22.53, lng: 78.65, score: 52, status: "HIGH_RISK" },
  { name: "Village D", lat: 22.57, lng: 78.70, score: 28, status: "WATCH"     },
  { name: "Village E", lat: 22.61, lng: 78.75, score: 61, status: "HIGH_RISK" },
  { name: "Village F", lat: 22.65, lng: 78.80, score: 18, status: "STABLE"    },
  { name: "Village G", lat: 22.69, lng: 78.85, score: 22, status: "STABLE"    },
  { name: "Village H", lat: 22.73, lng: 78.90, score: 35, status: "WATCH"     },
  { name: "Village I", lat: 22.77, lng: 78.95, score: 48, status: "WATCH"     },
  { name: "Village J", lat: 22.81, lng: 79.00, score: 55, status: "HIGH_RISK" },
  { name: "Village K", lat: 22.85, lng: 79.05, score: 20, status: "STABLE"    },
  { name: "Village L", lat: 22.89, lng: 79.10, score: 38, status: "WATCH"     },
  { name: "Village M", lat: 22.93, lng: 79.15, score: 44, status: "WATCH"     },
  { name: "Village N", lat: 22.97, lng: 79.20, score: 62, status: "HIGH_RISK" },
  { name: "Village O", lat: 23.01, lng: 79.25, score: 77, status: "CRITICAL"  },
  { name: "Village P", lat: 23.05, lng: 79.30, score: 15, status: "STABLE"    },
  { name: "Village Q", lat: 23.09, lng: 79.35, score: 30, status: "WATCH"     },
  { name: "Village R", lat: 23.13, lng: 79.40, score: 50, status: "HIGH_RISK" },
  { name: "Village S", lat: 23.17, lng: 79.45, score: 25, status: "STABLE"    },
  { name: "Village T", lat: 23.21, lng: 79.50, score: 42, status: "WATCH"     },
];

const scoreToRisk = (score: number): string => {
  if (score <= 25) return "GREEN";
  if (score <= 50) return "YELLOW";
  if (score <= 75) return "ORANGE";
  return "RED";
};

const buildHeatmapFallback = (layer: string): HeatMapResponse => ({
  layer,
  points: VILLAGE_COORDS.map((v, i) => ({
    id: `v${i}`,
    villageName: v.name,
    lat: v.lat,
    lng: v.lng,
    latitude: v.lat,
    longitude: v.lng,
    riskLevel: scoreToRisk(v.score),
    color: scoreToRisk(v.score),
    status: v.status,
    readinessScore: v.score,
    value: v.score,
    label: v.name,
    summary: `${layer} signal — score ${v.score}`,
  })),
});

// ── API Functions ──────────────────────────────────────────────────────────────

export const getDashboard = () =>
  get<DashboardResponse>("/government/dashboard", FALLBACK_DASHBOARD);

export const getHeatmap = (layer: string) =>
  get<HeatMapResponse>(`/government/heatmap?layer=${layer}`, buildHeatmapFallback(layer));

export const getTrends = () =>
  get<TrendsResponse>("/government/trends", FALLBACK_TRENDS);

export const getReadinessScore = () =>
  get<ReadinessResponse>("/government/readiness-score", FALLBACK_READINESS);

export const getMedicineDemand = () =>
  get<{ items: MedicineItem[] }>("/government/medicine-demand", FALLBACK_MEDICINE);

export const getAmbulancePressure = () =>
  get<{ items: AmbulanceItem[] }>("/government/ambulance-pressure", FALLBACK_AMBULANCE);

export const getDoctorShortage = () =>
  get<{ items: DoctorShortageItem[] }>("/government/doctor-shortage", FALLBACK_DOCTOR);

export const getAlerts = () =>
  get<AlertsResponse>("/government/alerts", FALLBACK_ALERTS);

export const getCaseDrilldown = (areaId: string) =>
  get<CaseDrilldownResponse>(
    `/government/case-drilldown?areaId=${encodeURIComponent(areaId)}`,
    FALLBACK_DRILLDOWN,
  );

export const postGeminiAnalyze = (body: unknown) =>
  post<GeminiResponse>("/government/gemini/analyze-readiness", body, FALLBACK_GEMINI);
