/**
 * Hospital Workflow API client — jeevan-online-hospital (port 5000)
 * Uses the same resilient pattern as govt-api.ts:
 * - Short 5s timeout
 * - Falls back to seeded demo data on any failure
 * - Dashboard always shows something useful even when backend is offline
 */

const BASE = "http://localhost:5000";

// ── Types ──────────────────────────────────────────────────────────────────────

export type Gender = "MALE" | "FEMALE" | "OTHER";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type RiskColor = "GREEN" | "YELLOW" | "RED";
export type ReferralStatus = "PENDING" | "APPROVED" | "REJECTED" | "MORE_INFO_REQUESTED";
export type ReferralSuggestion = "NOT_NEEDED" | "MAY_BE_CONSIDERED" | "URGENT_REVIEW_SUGGESTED";
export type EligibilityStatus = "INSURED" | "SCHEME_ELIGIBLE" | "UNINSURED" | "UNKNOWN";
export type VerificationStatus = "VERIFIED" | "PENDING" | "NOT_VERIFIED";
export type TaskPriority = "HIGH" | "MEDIUM" | "LOW";
export type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED";

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  village: string;
  phone?: string;
  conditionCategory: string;
  facilityId?: string;
  createdAt?: string;
}

export interface Vital {
  id?: string;
  temperature?: number;
  systolicBp?: number;
  diastolicBp?: number;
  pulse?: number;
  spo2?: number;
  respiratoryRate?: number;
  weight?: number;
  muac?: number;
  glucose?: number;
  recordedAt?: string;
  createdAt?: string;
}

export interface Visit {
  id: string;
  patientId: string;
  healthWorkerId?: string;
  visitDate?: string;
  symptoms?: string[];
  notes?: string;
  vitals?: Vital[];
  createdAt?: string;
}

export interface RiskAssessment {
  id: string;
  patientId?: string;
  visitId?: string;
  riskScore: number;
  riskLevel: RiskLevel;
  riskColor: RiskColor;
  riskReasons?: string[];
  referralSuggestion?: ReferralSuggestion;
  followUpSuggestion?: string;
  insuranceSchemeReminder?: string;
  source?: "GEMINI" | "FALLBACK";
  createdAt?: string;
}

export interface AISummary {
  id: string;
  patientId?: string;
  visitId?: string;
  riskAssessmentId?: string;
  summaryText?: string;
  riskReasons?: string[];
  possibleOutcomeSuggestion?: string;
  referralSuggestion?: ReferralSuggestion;
  followUpSuggestion?: string;
  insuranceSchemeReminder?: string;
  safetyDisclaimer?: string;
  source?: "GEMINI" | "FALLBACK";
  reviewedByDoctor?: boolean;
  doctorFeedback?: string;
  createdAt?: string;
}

export interface InsuranceScheme {
  id: string;
  patientId?: string;
  schemeName?: string;
  insuranceProvider?: string;
  policyOrCardNumber?: string;
  eligibilityStatus: EligibilityStatus;
  validityDate?: string;
  verificationStatus: VerificationStatus;
  notes?: string;
  patient?: Patient;
  createdAt?: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority: TaskPriority;
  status: TaskStatus;
  patient?: Patient;
  assignedToId?: string;
}

export interface Referral {
  id: string;
  status: ReferralStatus;
  reason?: string;
  healthWorkerNotes?: string;
  doctorNotes?: string;
  rejectionReason?: string;
  followUpDate?: string;
  patient?: Patient;
  visit?: Visit;
  latestVitals?: Vital;
  riskAssessment?: RiskAssessment;
  aiSummary?: AISummary;
  insuranceSchemeStatus?: InsuranceScheme;
  requestedBy?: { id: string; name?: string };
  reviewedBy?: { id: string; name?: string };
  createdAt?: string;
}

export interface HighRiskEntry {
  patient: Patient;
  latestVisit?: Visit;
  latestVitals?: Vital;
  riskAssessment?: RiskAssessment;
  aiSummary?: AISummary;
  referralStatus?: ReferralStatus | null;
  latestReferral?: Referral;
  insuranceSchemeStatus?: InsuranceScheme | { eligibilityStatus: EligibilityStatus; verificationStatus: VerificationStatus };
  pendingTasks?: Task[];
}

export interface HWDashboard {
  date?: string;
  counts: {
    visitsToday?: number;
    tasksDueToday: number;
    overdueTasks: number;
    activeReferrals: number;
    insurancePendingRecords: number;
    highRiskPatients: number;
  };
  todayVisits?: Visit[];
  tasksDueToday: Task[];
  overdueTasks: Task[];
  activeReferrals: Referral[];
  insurancePendingRecords: InsuranceScheme[];
  highRiskPatients: HighRiskEntry[];
}

export interface OverdueScreenings {
  cutoffDate?: string;
  overdueTasks: Task[];
  screeningDuePatients: Array<{
    patient: Patient;
    latestVisit?: Visit;
    latestVitals?: Vital;
    insuranceSchemeStatus?: InsuranceScheme | { eligibilityStatus: EligibilityStatus; verificationStatus: VerificationStatus };
    pendingTasks?: Task[];
  }>;
}

export interface GeminiRiskResult {
  riskAssessment: RiskAssessment;
  aiSummary: AISummary;
  task?: Task;
  aiMeta?: {
    usedFallback: boolean;
    fallbackReason?: string;
    validationWarnings?: string[];
  };
}

export interface DoctorPatientSummary {
  patient: Patient;
  latestVisit?: Visit;
  latestVitals?: Vital;
  symptoms?: string[];
  riskAssessment?: RiskAssessment;
  aiSummary?: AISummary;
  riskReasons?: string[];
  possibleOutcomeSuggestion?: string;
  referralSuggestion?: ReferralSuggestion;
  insuranceSchemeStatus?: InsuranceScheme | { eligibilityStatus: EligibilityStatus; verificationStatus: VerificationStatus };
  referralStatus?: ReferralStatus | null;
  latestReferral?: Referral;
  pendingTasks?: Task[];
}

export interface PendingReviewItem {
  type: "REFERRAL_REVIEW" | "AI_SUMMARY_REVIEW";
  patient: Patient;
  latestVisit?: Visit;
  latestVitals?: Vital;
  riskAssessment?: RiskAssessment;
  aiSummary?: AISummary;
  referral?: Referral;
  insuranceSchemeStatus?: InsuranceScheme | { eligibilityStatus: EligibilityStatus; verificationStatus: VerificationStatus };
  pendingTasks?: Task[];
}

// ── Resilient fetch (with fallback) ───────────────────────────────────────────

async function apiFetch<T>(
  method: string,
  path: string,
  fallback: T,
  body?: unknown,
): Promise<T> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return fallback;
    const json = await res.json();
    // Backend wraps in { success, message, data } — unwrap it
    return (json?.data !== undefined ? json.data : json) as T;
  } catch {
    return fallback;
  }
}

// Mutations (throw on error — don't fall back silently)
async function apiMutate<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<{ success: boolean; message: string; data: T }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
    return json;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

const getWithFallback = <T>(path: string, fallback: T) => apiFetch<T>("GET", path, fallback);

// ── Seeded demo fallback data (mirrors docs/demo-data.md exactly) ─────────────

const DEMO_PATIENT_SUNITA: Patient = {
  id: "demo-sunita-001",
  name: "Sunita Jadhav",
  age: 28,
  gender: "FEMALE",
  village: "Khed",
  conditionCategory: "PREGNANCY",
};

const DEMO_PATIENT_AARAV: Patient = {
  id: "demo-aarav-002",
  name: "Aarav Patil",
  age: 6,
  gender: "MALE",
  village: "Nashik",
  conditionCategory: "PEDIATRIC",
};

const DEMO_PATIENT_MAHESH: Patient = {
  id: "demo-mahesh-003",
  name: "Mahesh Kulkarni",
  age: 54,
  gender: "MALE",
  village: "Pune",
  conditionCategory: "CHRONIC_DISEASE",
};

const DEMO_PATIENT_LATA: Patient = {
  id: "demo-lata-004",
  name: "Lata More",
  age: 32,
  gender: "FEMALE",
  village: "Solapur",
  conditionCategory: "ANEMIA",
};

const DEMO_RISK_SUNITA: RiskAssessment = {
  id: "demo-risk-001",
  patientId: "demo-sunita-001",
  riskScore: 9,
  riskLevel: "HIGH",
  riskColor: "RED",
  riskReasons: ["Severe headache during pregnancy", "Abnormal BP: 162/106", "Swelling in feet", "Blurred vision reported"],
  referralSuggestion: "URGENT_REVIEW_SUGGESTED",
  followUpSuggestion: "Urgent doctor review within 24 hours",
  insuranceSchemeReminder: "Verify Janani Suraksha Yojana eligibility",
  source: "GEMINI",
};

const DEMO_RISK_AARAV: RiskAssessment = {
  id: "demo-risk-002",
  patientId: "demo-aarav-002",
  riskScore: 8,
  riskLevel: "HIGH",
  riskColor: "RED",
  riskReasons: ["Fast breathing", "Chest indrawing", "SpO₂ 91%"],
  referralSuggestion: "URGENT_REVIEW_SUGGESTED",
  source: "GEMINI",
};

const DEMO_RISK_MAHESH: RiskAssessment = {
  id: "demo-risk-003",
  patientId: "demo-mahesh-003",
  riskScore: 6,
  riskLevel: "MEDIUM",
  riskColor: "YELLOW",
  riskReasons: ["Fasting glucose 210 mg/dL", "BP 148/92", "Fatigue and increased thirst"],
  referralSuggestion: "MAY_BE_CONSIDERED",
  source: "GEMINI",
};

const DEMO_AI_SUNITA: AISummary = {
  id: "demo-ai-001",
  patientId: "demo-sunita-001",
  summaryText: "28-year-old pregnant patient presents with severe headache, blurred vision, and foot swelling in third trimester. Vitals indicate possible pre-eclampsia. Urgent obstetric evaluation recommended.",
  riskReasons: ["BP 162/106 indicates possible pre-eclampsia", "Danger signs present in third trimester"],
  possibleOutcomeSuggestion: "Risk of eclamptic seizure if untreated. Immediate specialist review advised.",
  referralSuggestion: "URGENT_REVIEW_SUGGESTED",
  safetyDisclaimer: "AI-generated clinical support. Doctor review required.",
  source: "GEMINI",
};

const DEMO_AI_AARAV: AISummary = {
  id: "demo-ai-002",
  patientId: "demo-aarav-002",
  summaryText: "6-year-old male with fast breathing, chest indrawing, and low oxygen saturation. Clinical signs suggest childhood pneumonia requiring urgent evaluation.",
  riskReasons: ["SpO₂ 91% below safe threshold", "Chest indrawing indicating respiratory distress"],
  possibleOutcomeSuggestion: "Risk of respiratory failure if oxygen support is delayed.",
  referralSuggestion: "URGENT_REVIEW_SUGGESTED",
  safetyDisclaimer: "AI-generated clinical support. Doctor review required.",
  source: "GEMINI",
};

const DEMO_VITALS_SUNITA: Vital = {
  systolicBp: 162,
  diastolicBp: 106,
  pulse: 108,
  spo2: 97,
  respiratoryRate: 22,
  temperature: 37.1,
  weight: 68,
};

const DEMO_VITALS_AARAV: Vital = {
  pulse: 124,
  spo2: 91,
  respiratoryRate: 48,
  temperature: 38.6,
  weight: 18,
};

const DEMO_VITALS_MAHESH: Vital = {
  systolicBp: 148,
  diastolicBp: 92,
  pulse: 84,
  spo2: 96,
  glucose: 210,
  temperature: 36.8,
  weight: 72,
};

const DEMO_TASK_SUNITA: Task = {
  id: "demo-task-001",
  title: "Urgent doctor review needed — Sunita Jadhav",
  description: "High-risk pregnancy with abnormal vitals. Refer to doctor immediately.",
  dueDate: new Date().toISOString(),
  priority: "HIGH",
  status: "PENDING",
  patient: DEMO_PATIENT_SUNITA,
};

const DEMO_TASK_AARAV: Task = {
  id: "demo-task-002",
  title: "Follow up: Aarav Patil — pediatric referral",
  description: "Pending referral for childhood pneumonia. Confirm doctor review.",
  dueDate: new Date().toISOString(),
  priority: "HIGH",
  status: "PENDING",
  patient: DEMO_PATIENT_AARAV,
};

const DEMO_TASK_OVERDUE_MAHESH: Task = {
  id: "demo-task-003",
  title: "Overdue: Mahesh Kulkarni — diabetes follow-up",
  description: "Monthly diabetes monitoring overdue. Repeat glucose and BP check.",
  dueDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  priority: "MEDIUM",
  status: "PENDING",
  patient: DEMO_PATIENT_MAHESH,
};

const DEMO_TASK_OVERDUE_LATA: Task = {
  id: "demo-task-004",
  title: "Overdue: Lata More — anemia screening",
  description: "Routine anemia follow-up overdue. Schedule visit.",
  dueDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
  priority: "LOW",
  status: "PENDING",
  patient: DEMO_PATIENT_LATA,
};

const DEMO_REFERRAL_AARAV: Referral = {
  id: "demo-ref-001",
  status: "PENDING",
  reason: "High-risk pediatric pneumonia with urgent review suggested.",
  healthWorkerNotes: "Child has fast breathing and chest indrawing. SpO₂ at 91%.",
  patient: DEMO_PATIENT_AARAV,
  riskAssessment: DEMO_RISK_AARAV,
  aiSummary: DEMO_AI_AARAV,
  latestVitals: DEMO_VITALS_AARAV,
  insuranceSchemeStatus: { id: "ins-002", eligibilityStatus: "UNKNOWN", verificationStatus: "PENDING" },
  createdAt: new Date().toISOString(),
};

const DEMO_INSURANCE_SUNITA: InsuranceScheme = {
  id: "demo-ins-001",
  patientId: "demo-sunita-001",
  schemeName: "Janani Suraksha Yojana",
  eligibilityStatus: "SCHEME_ELIGIBLE",
  verificationStatus: "PENDING",
  notes: "Documents pending verification.",
  patient: DEMO_PATIENT_SUNITA,
};

const DEMO_INSURANCE_MAHESH: InsuranceScheme = {
  id: "demo-ins-002",
  patientId: "demo-mahesh-003",
  schemeName: "PM-JAY",
  eligibilityStatus: "UNKNOWN",
  verificationStatus: "NOT_VERIFIED",
  patient: DEMO_PATIENT_MAHESH,
};

const DEMO_HIGH_RISK_ENTRIES: HighRiskEntry[] = [
  {
    patient: DEMO_PATIENT_SUNITA,
    latestVitals: DEMO_VITALS_SUNITA,
    riskAssessment: DEMO_RISK_SUNITA,
    aiSummary: DEMO_AI_SUNITA,
    referralStatus: "APPROVED",
    insuranceSchemeStatus: { eligibilityStatus: "SCHEME_ELIGIBLE", verificationStatus: "PENDING" },
    pendingTasks: [DEMO_TASK_SUNITA],
  },
  {
    patient: DEMO_PATIENT_AARAV,
    latestVitals: DEMO_VITALS_AARAV,
    riskAssessment: DEMO_RISK_AARAV,
    aiSummary: DEMO_AI_AARAV,
    referralStatus: "PENDING",
    latestReferral: DEMO_REFERRAL_AARAV,
    insuranceSchemeStatus: { eligibilityStatus: "UNKNOWN", verificationStatus: "PENDING" },
    pendingTasks: [DEMO_TASK_AARAV],
  },
];

const DEMO_HW_DASHBOARD: HWDashboard = {
  date: new Date().toISOString(),
  counts: {
    visitsToday: 2,
    tasksDueToday: 2,
    overdueTasks: 2,
    activeReferrals: 1,
    insurancePendingRecords: 2,
    highRiskPatients: 2,
  },
  todayVisits: [],
  tasksDueToday: [DEMO_TASK_SUNITA, DEMO_TASK_AARAV],
  overdueTasks: [DEMO_TASK_OVERDUE_MAHESH, DEMO_TASK_OVERDUE_LATA],
  activeReferrals: [DEMO_REFERRAL_AARAV],
  insurancePendingRecords: [DEMO_INSURANCE_SUNITA, DEMO_INSURANCE_MAHESH],
  highRiskPatients: DEMO_HIGH_RISK_ENTRIES,
};

const DEMO_PATIENTS: Patient[] = [
  DEMO_PATIENT_SUNITA,
  DEMO_PATIENT_AARAV,
  DEMO_PATIENT_MAHESH,
  DEMO_PATIENT_LATA,
];

const DEMO_PENDING_REFERRALS: Referral[] = [DEMO_REFERRAL_AARAV];

const DEMO_OVERDUE_SCREENINGS: OverdueScreenings = {
  cutoffDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
  overdueTasks: [DEMO_TASK_OVERDUE_MAHESH, DEMO_TASK_OVERDUE_LATA],
  screeningDuePatients: [
    {
      patient: DEMO_PATIENT_MAHESH,
      latestVitals: DEMO_VITALS_MAHESH,
      insuranceSchemeStatus: { eligibilityStatus: "UNKNOWN", verificationStatus: "NOT_VERIFIED" },
      pendingTasks: [DEMO_TASK_OVERDUE_MAHESH],
    },
    {
      patient: DEMO_PATIENT_LATA,
      insuranceSchemeStatus: { eligibilityStatus: "UNINSURED", verificationStatus: "NOT_VERIFIED" },
      pendingTasks: [DEMO_TASK_OVERDUE_LATA],
    },
  ],
};

const DEMO_DOCTOR_SUMMARY: DoctorPatientSummary = {
  patient: DEMO_PATIENT_AARAV,
  latestVitals: DEMO_VITALS_AARAV,
  symptoms: ["fast breathing", "chest indrawing", "fever"],
  riskAssessment: DEMO_RISK_AARAV,
  aiSummary: DEMO_AI_AARAV,
  insuranceSchemeStatus: { eligibilityStatus: "UNKNOWN", verificationStatus: "PENDING" },
  referralStatus: "PENDING",
  latestReferral: DEMO_REFERRAL_AARAV,
  pendingTasks: [DEMO_TASK_AARAV],
};

// ── Patient APIs ───────────────────────────────────────────────────────────────

export const getPatients = () =>
  getWithFallback<Patient[]>("/api/patients", DEMO_PATIENTS);

export const getPatient = (id: string) =>
  getWithFallback<Patient>(`/api/patients/${id}`, DEMO_PATIENTS[0]);

export const getPatientVisits = (id: string) =>
  getWithFallback<Visit[]>(`/api/patients/${id}/visits`, []);

export const getPatientInsuranceSchemes = (id: string) =>
  getWithFallback<InsuranceScheme[]>(`/api/patients/${id}/insurance-schemes`, []);

export const getPatientAiSummary = (id: string) =>
  getWithFallback<AISummary>(`/api/patients/${id}/ai-summary`, DEMO_AI_SUNITA);

export const createPatient = (body: {
  name: string; age: number; gender: Gender; village: string;
  phone: string; conditionCategory: string; facilityId: string; createdById: string;
}) => apiMutate<Patient>("POST", "/api/patients", body);

// ── Visit APIs ────────────────────────────────────────────────────────────────

export const createVisit = (body: {
  patientId: string; healthWorkerId: string; visitDate?: string;
  symptoms: string[]; notes?: string; vitals?: Partial<Vital>;
}) => apiMutate<Visit>("POST", "/api/visits", body);

// ── Risk & AI APIs ────────────────────────────────────────────────────────────

export const generateGeminiRisk = (body: { patientId: string; visitId: string }) =>
  apiMutate<GeminiRiskResult>("POST", "/api/risk-assessments/gemini-calculate", body);

export const getHighRiskAssessments = () =>
  getWithFallback<RiskAssessment[]>("/api/risk-assessments/high-risk", [DEMO_RISK_SUNITA, DEMO_RISK_AARAV]);

export const patchAiSummaryDoctorFeedback = (
  id: string,
  body: { reviewedByDoctor: boolean; doctorFeedback: string },
) => apiMutate<AISummary>("PATCH", `/api/ai-summary/${id}/doctor-feedback`, body);

// ── Insurance/Scheme APIs ─────────────────────────────────────────────────────

export const createInsuranceScheme = (body: {
  patientId: string; schemeName?: string; insuranceProvider?: string;
  policyOrCardNumber?: string; eligibilityStatus: EligibilityStatus;
  validityDate?: string; verificationStatus: VerificationStatus; notes?: string;
}) => apiMutate<InsuranceScheme>("POST", "/api/insurance-schemes", body);

export const updateInsuranceScheme = (id: string, body: Partial<InsuranceScheme>) =>
  apiMutate<InsuranceScheme>("PATCH", `/api/insurance-schemes/${id}`, body);

// ── Referral APIs ─────────────────────────────────────────────────────────────

export const createReferral = (body: {
  patientId: string; visitId?: string; riskAssessmentId?: string;
  aiSummaryId?: string; requestedById: string; reason: string; healthWorkerNotes?: string;
}) => apiMutate<Referral>("POST", "/api/referrals", body);

export const getPendingReferrals = () =>
  getWithFallback<Referral[]>("/api/referrals/pending", DEMO_PENDING_REFERRALS);

export const getReferral = (id: string) =>
  getWithFallback<Referral>(`/api/referrals/${id}`, DEMO_REFERRAL_AARAV);

export const approveReferral = (
  id: string,
  body: { reviewedById: string; doctorNotes?: string; followUpDate?: string },
) => apiMutate<{ referral: Referral; task?: Task }>("PATCH", `/api/referrals/${id}/approve`, body);

export const rejectReferral = (
  id: string,
  body: { reviewedById: string; rejectionReason: string; doctorNotes?: string; followUpDate?: string },
) => apiMutate<{ referral: Referral; task?: Task }>("PATCH", `/api/referrals/${id}/reject`, body);

export const requestMoreInfo = (
  id: string,
  body: { reviewedById: string; doctorNotes: string; followUpDate?: string },
) => apiMutate<{ referral: Referral; task?: Task }>("PATCH", `/api/referrals/${id}/request-more-info`, body);

// ── Doctor APIs ───────────────────────────────────────────────────────────────

export const getDoctorHighRiskQueue = () =>
  getWithFallback<HighRiskEntry[]>("/api/doctor/high-risk-queue", DEMO_HIGH_RISK_ENTRIES);

export const getDoctorPendingReviews = () =>
  getWithFallback<PendingReviewItem[]>("/api/doctor/pending-reviews", [
    { type: "REFERRAL_REVIEW", patient: DEMO_PATIENT_AARAV, riskAssessment: DEMO_RISK_AARAV, aiSummary: DEMO_AI_AARAV, referral: DEMO_REFERRAL_AARAV, latestVitals: DEMO_VITALS_AARAV, insuranceSchemeStatus: { eligibilityStatus: "UNKNOWN", verificationStatus: "PENDING" }, pendingTasks: [DEMO_TASK_AARAV] },
  ]);

export const getDoctorPatientSummary = (patientId: string) =>
  getWithFallback<DoctorPatientSummary>(`/api/doctor/patient-summary/${patientId}`, DEMO_DOCTOR_SUMMARY);

// ── Health Worker APIs ────────────────────────────────────────────────────────

export const getHWDailyDashboard = () =>
  getWithFallback<HWDashboard>("/api/health-worker/daily-dashboard", DEMO_HW_DASHBOARD);

export const getHWHighRiskPatients = () =>
  getWithFallback<HighRiskEntry[]>("/api/health-worker/high-risk-patients", DEMO_HIGH_RISK_ENTRIES);

export const getHWOverdueScreenings = () =>
  getWithFallback<OverdueScreenings>("/api/health-worker/overdue-screenings", DEMO_OVERDUE_SCREENINGS);

// ── Task APIs ────────────────────────────────────────────────────────────────

export const getDailyFollowups = () =>
  getWithFallback<Task[]>("/api/tasks/daily-followups", [DEMO_TASK_SUNITA, DEMO_TASK_AARAV]);

export const getOverdueTasks = () =>
  getWithFallback<Task[]>("/api/tasks/overdue", [DEMO_TASK_OVERDUE_MAHESH, DEMO_TASK_OVERDUE_LATA]);

export const completeTask = (id: string) =>
  apiMutate<Task>("PATCH", `/api/tasks/${id}/complete`);
