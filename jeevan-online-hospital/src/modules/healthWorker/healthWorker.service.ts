import { prisma } from "../../lib/prisma";

const patientSelect = {
  id: true,
  name: true,
  age: true,
  gender: true,
  village: true,
  conditionCategory: true,
  facilityId: true,
  createdAt: true,
};

const vitalsSelect = {
  id: true,
  temperature: true,
  systolicBp: true,
  diastolicBp: true,
  pulse: true,
  spo2: true,
  respiratoryRate: true,
  weight: true,
  muac: true,
  glucose: true,
  createdAt: true,
};

const visitSelect = {
  id: true,
  patientId: true,
  healthWorkerId: true,
  visitDate: true,
  symptoms: true,
  notes: true,
  vitals: {
    orderBy: { createdAt: "desc" as const },
    select: vitalsSelect,
  },
};

const riskAssessmentSelect = {
  id: true,
  patientId: true,
  visitId: true,
  riskScore: true,
  riskLevel: true,
  riskColor: true,
  riskReasons: true,
  referralSuggestion: true,
  followUpSuggestion: true,
  insuranceSchemeReminder: true,
  source: true,
  createdAt: true,
};

const aiSummarySelect = {
  id: true,
  patientId: true,
  visitId: true,
  riskAssessmentId: true,
  summaryText: true,
  riskReasons: true,
  possibleOutcomeSuggestion: true,
  safetyDisclaimer: true,
  source: true,
  generatedAt: true,
  reviewedByDoctor: true,
  doctorFeedback: true,
};

const taskSelect = {
  id: true,
  patientId: true,
  assignedToId: true,
  title: true,
  description: true,
  dueDate: true,
  priority: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  patient: {
    select: patientSelect,
  },
};

const referralSelect = {
  id: true,
  patientId: true,
  visitId: true,
  riskAssessmentId: true,
  aiSummaryId: true,
  requestedById: true,
  reviewedById: true,
  status: true,
  reason: true,
  healthWorkerNotes: true,
  doctorNotes: true,
  followUpDate: true,
  createdAt: true,
  updatedAt: true,
};

const insuranceSchemeSelect = {
  id: true,
  eligibilityStatus: true,
  verificationStatus: true,
  schemeName: true,
  insuranceProvider: true,
  validityDate: true,
  notes: true,
  createdAt: true,
};

const userSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  facilityId: true,
  createdAt: true,
  updatedAt: true,
};

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfToday() {
  const date = new Date();
  date.setHours(23, 59, 59, 999);
  return date;
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function priorityRank(priority: "LOW" | "MEDIUM" | "HIGH") {
  return { HIGH: 3, MEDIUM: 2, LOW: 1 }[priority];
}

function sortTasks<T extends { priority: "LOW" | "MEDIUM" | "HIGH"; dueDate: Date | null }>(tasks: T[]) {
  return tasks.sort((a, b) => {
    const priorityDifference = priorityRank(b.priority) - priorityRank(a.priority);

    if (priorityDifference !== 0) {
      return priorityDifference;
    }

    return (a.dueDate?.getTime() || Number.MAX_SAFE_INTEGER) - (b.dueDate?.getTime() || Number.MAX_SAFE_INTEGER);
  });
}

function insuranceStatusOrUnknown(
  insuranceScheme: Awaited<ReturnType<typeof getLatestInsuranceScheme>>,
) {
  return insuranceScheme
    ? {
        eligibilityStatus: insuranceScheme.eligibilityStatus,
        verificationStatus: insuranceScheme.verificationStatus,
        schemeName: insuranceScheme.schemeName,
        insuranceProvider: insuranceScheme.insuranceProvider,
        validityDate: insuranceScheme.validityDate,
        notes: insuranceScheme.notes,
        createdAt: insuranceScheme.createdAt,
      }
    : {
        eligibilityStatus: "UNKNOWN",
        verificationStatus: "PENDING",
      };
}

async function getLatestInsuranceScheme(patientId: string) {
  return prisma.insuranceScheme.findFirst({
    where: { patientId },
    orderBy: { createdAt: "desc" },
    select: insuranceSchemeSelect,
  });
}

async function getLatestVisit(patientId: string) {
  return prisma.visit.findFirst({
    where: { patientId },
    orderBy: { visitDate: "desc" },
    select: visitSelect,
  });
}

async function getLatestAiSummary(patientId: string) {
  return prisma.aISummary.findFirst({
    where: { patientId },
    orderBy: { generatedAt: "desc" },
    select: aiSummarySelect,
  });
}

async function getLatestReferral(patientId: string) {
  return prisma.referral.findFirst({
    where: { patientId },
    orderBy: { createdAt: "desc" },
    select: referralSelect,
  });
}

async function getPendingTasks(patientId: string) {
  const tasks = await prisma.task.findMany({
    where: {
      patientId,
      status: { not: "COMPLETED" },
    },
    orderBy: { dueDate: "asc" },
    select: taskSelect,
  });

  return sortTasks(tasks);
}

async function hydrateHighRiskPatient(riskAssessment: {
  patientId: string;
  visitId: string;
  id: string;
  riskScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  riskColor: "GREEN" | "YELLOW" | "RED";
  riskReasons: string[];
  referralSuggestion: "NOT_NEEDED" | "MAY_BE_CONSIDERED" | "URGENT_REVIEW_SUGGESTED";
  followUpSuggestion: string | null;
  insuranceSchemeReminder: string | null;
  source: "GEMINI" | "FALLBACK";
  createdAt: Date;
  patient: any;
}) {
  const [latestVisit, latestAiSummary, latestReferral, latestInsuranceScheme, pendingTasks] = await Promise.all([
    getLatestVisit(riskAssessment.patientId),
    getLatestAiSummary(riskAssessment.patientId),
    getLatestReferral(riskAssessment.patientId),
    getLatestInsuranceScheme(riskAssessment.patientId),
    getPendingTasks(riskAssessment.patientId),
  ]);

  return {
    patient: riskAssessment.patient,
    latestVisit,
    latestVitals: latestVisit?.vitals[0] || null,
    riskAssessment,
    aiSummary: latestAiSummary,
    referralStatus: latestReferral?.status || null,
    latestReferral,
    insuranceSchemeStatus: insuranceStatusOrUnknown(latestInsuranceScheme),
    pendingTasks,
  };
}

export async function listHealthWorkers() {
  return prisma.user.findMany({
    where: { role: "HEALTH_WORKER" },
    orderBy: { createdAt: "desc" },
    select: userSelect,
  });
}

export async function createHealthWorker(input: { name: string; email: string; phone?: string; facilityId: string }) {
  return prisma.user.create({
    data: { ...input, role: "HEALTH_WORKER" },
    select: userSelect,
  });
}

export async function updateHealthWorker(
  id: string,
  input: Partial<{ name: string; email: string; phone?: string; facilityId: string }>,
) {
  return prisma.user.update({
    where: { id },
    data: input,
    select: userSelect,
  });
}

export async function deleteHealthWorker(id: string) {
  await prisma.user.delete({ where: { id } });
  return { id };
}

export async function getDailyDashboard() {
  const [todayVisits, todayTasks, overdueTasks, pendingReferrals, pendingInsuranceSchemes, highRiskPatients] = await Promise.all([
    prisma.visit.findMany({
      where: {
        visitDate: {
          gte: startOfToday(),
          lte: endOfToday(),
        },
      },
      orderBy: { visitDate: "desc" },
      select: {
        ...visitSelect,
        patient: {
          select: patientSelect,
        },
      },
    }),
    prisma.task.findMany({
      where: {
        status: { not: "COMPLETED" },
        dueDate: {
          gte: startOfToday(),
          lte: endOfToday(),
        },
      },
      orderBy: { dueDate: "asc" },
      select: taskSelect,
    }),
    prisma.task.findMany({
      where: {
        status: { not: "COMPLETED" },
        dueDate: { lt: startOfToday() },
      },
      orderBy: { dueDate: "asc" },
      select: taskSelect,
    }),
    prisma.referral.findMany({
      where: { status: { in: ["PENDING", "MORE_INFO_REQUESTED"] } },
      orderBy: { createdAt: "desc" },
      select: {
        ...referralSelect,
        patient: {
          select: patientSelect,
        },
      },
    }),
    prisma.insuranceScheme.findMany({
      where: {
        OR: [{ eligibilityStatus: "UNKNOWN" }, { verificationStatus: { in: ["PENDING", "NOT_VERIFIED"] } }],
      },
      orderBy: { createdAt: "desc" },
      select: {
        ...insuranceSchemeSelect,
        patient: {
          select: patientSelect,
        },
      },
    }),
    listHealthWorkerHighRiskPatients(),
  ]);

  return {
    date: startOfToday().toISOString(),
    counts: {
      visitsToday: todayVisits.length,
      tasksDueToday: todayTasks.length,
      overdueTasks: overdueTasks.length,
      activeReferrals: pendingReferrals.length,
      insurancePendingRecords: pendingInsuranceSchemes.length,
      highRiskPatients: highRiskPatients.length,
    },
    todayVisits: todayVisits.map((visit) => ({
      ...visit,
      latestVitals: visit.vitals[0] || null,
    })),
    tasksDueToday: sortTasks(todayTasks),
    overdueTasks: sortTasks(overdueTasks),
    activeReferrals: pendingReferrals,
    insurancePendingRecords: pendingInsuranceSchemes,
    highRiskPatients,
  };
}

export async function listHealthWorkerHighRiskPatients() {
  const highRiskAssessments = await prisma.riskAssessment.findMany({
    where: { riskLevel: "HIGH" },
    orderBy: [{ createdAt: "desc" }, { riskScore: "desc" }],
    select: {
      ...riskAssessmentSelect,
      patient: {
        select: patientSelect,
      },
    },
    take: 100,
  });
  const latestByPatient = new Map<string, (typeof highRiskAssessments)[number]>();

  for (const assessment of highRiskAssessments) {
    if (!latestByPatient.has(assessment.patientId)) {
      latestByPatient.set(assessment.patientId, assessment);
    }
  }

  const rows = await Promise.all(Array.from(latestByPatient.values()).map(hydrateHighRiskPatient));

  return rows.sort((a, b) => {
    const dateDifference = b.riskAssessment.createdAt.getTime() - a.riskAssessment.createdAt.getTime();

    if (dateDifference !== 0) {
      return dateDifference;
    }

    return b.riskAssessment.riskScore - a.riskAssessment.riskScore;
  });
}

export async function listOverdueScreenings() {
  const cutoff = daysAgo(30);
  const [overdueTasks, patients, recentVisits] = await Promise.all([
    prisma.task.findMany({
      where: {
        status: { not: "COMPLETED" },
        dueDate: { lt: startOfToday() },
      },
      orderBy: { dueDate: "asc" },
      select: taskSelect,
    }),
    prisma.patient.findMany({
      where: {
        createdAt: { lt: cutoff },
      },
      orderBy: { createdAt: "asc" },
      select: patientSelect,
    }),
    prisma.visit.findMany({
      where: {
        visitDate: { gte: cutoff },
      },
      select: {
        patientId: true,
      },
    }),
  ]);
  const recentlyVisitedPatientIds = new Set(recentVisits.map((visit) => visit.patientId));
  const patientsWithoutRecentVisit = patients.filter((patient) => !recentlyVisitedPatientIds.has(patient.id));

  const screeningDuePatients = await Promise.all(
    patientsWithoutRecentVisit.map(async (patient) => {
      const [latestVisit, latestInsuranceScheme, pendingTasks] = await Promise.all([
        getLatestVisit(patient.id),
        getLatestInsuranceScheme(patient.id),
        getPendingTasks(patient.id),
      ]);

      return {
        patient,
        latestVisit,
        latestVitals: latestVisit?.vitals[0] || null,
        insuranceSchemeStatus: insuranceStatusOrUnknown(latestInsuranceScheme),
        pendingTasks,
      };
    }),
  );

  return {
    cutoffDate: cutoff.toISOString(),
    overdueTasks: sortTasks(overdueTasks),
    screeningDuePatients,
  };
}
