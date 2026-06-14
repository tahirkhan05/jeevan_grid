/**
 * API client for jeevan-online-personalized (port 5001)
 * Auth: mock headers x-user-id + x-user-role
 */

export const ONLINE_API = "http://localhost:5001";

export interface ApiUser {
  id: string;   // MongoDB ObjectId — used as both userId and patientId
  role: "PATIENT" | "AGENT" | "DOCTOR" | "ADMIN";
}

function authHeaders(user: ApiUser): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "x-user-id": user.id,
    "x-user-role": user.role,
  };
}

async function request<T>(
  method: string,
  path: string,
  user: ApiUser,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${ONLINE_API}${path}`, {
    method,
    headers: authHeaders(user),
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw new Error(err?.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Patient dashboard ─────────────────────────────────────────────────────────
export const getDashboard = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/dashboard`, user);

export const getHealthStatus = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/health-status`, user);

// ── Vitals ────────────────────────────────────────────────────────────────────
export const getLatestVitals = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/vitals/latest`, user);

export const getAllVitals = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/vitals`, user);

export const postVitals = (user: ApiUser, data: unknown) =>
  request<any>("POST", `/api/patients/${user.id}/vitals`, user, data);

// ── Care plans ────────────────────────────────────────────────────────────────
export const getCarePlans = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/care-plans`, user);

export const getCareTasks = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/care-tasks`, user);

// ── Follow-ups ────────────────────────────────────────────────────────────────
export const getFollowUps = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/follow-ups`, user);

export const postFollowUp = (user: ApiUser, data: unknown) =>
  request<any>("POST", `/api/patients/${user.id}/follow-ups`, user, data);

export const patchFollowUp = (user: ApiUser, followUpId: string, data: unknown) =>
  request<any>("PATCH", `/api/patients/${user.id}/follow-ups/${followUpId}`, user, data);

// ── Reports ───────────────────────────────────────────────────────────────────
export const getReports = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/reports`, user);

// ── Progress ──────────────────────────────────────────────────────────────────
export const getProgress = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/progress`, user);

// ── Risk assessment ───────────────────────────────────────────────────────────
export const postRiskAssessment = (user: ApiUser, data: unknown) =>
  request<any>("POST", `/api/patients/${user.id}/risk-assessments`, user, data);

// ── Help ──────────────────────────────────────────────────────────────────────
export const getHelp = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/help`, user);

export const postEmergencyEscalation = (user: ApiUser, data: unknown) =>
  request<any>("POST", `/api/patients/${user.id}/help/emergency-escalation`, user, data);

// ── Condition pathways ────────────────────────────────────────────────────────
export const submitPregnancyIntake = (user: ApiUser, data: unknown) =>
  request<any>("POST", `/api/patients/${user.id}/pregnancy/intake`, user, data);

export const getPregnancyDashboard = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/pregnancy/dashboard`, user);

export const submitDiabetesIntake = (user: ApiUser, data: unknown) =>
  request<any>("POST", `/api/patients/${user.id}/diabetes/intake`, user, data);

export const getDiabetesDashboard = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/diabetes/dashboard`, user);

export const submitPneumoniaIntake = (user: ApiUser, data: unknown) =>
  request<any>("POST", `/api/patients/${user.id}/pneumonia/intake`, user, data);

export const getPneumoniaDashboard = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/pneumonia/dashboard`, user);

export const submitMenstrualPcosIntake = (user: ApiUser, data: unknown) =>
  request<any>("POST", `/api/patients/${user.id}/menstrual-pcos/intake`, user, data);

export const getMenstrualPcosDashboard = (user: ApiUser) =>
  request<any>("GET", `/api/patients/${user.id}/menstrual-pcos/dashboard`, user);
