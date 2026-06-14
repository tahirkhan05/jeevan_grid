import { prisma } from "../../lib/prisma";
import { ApiError } from "../../utils/http";

const patientSelect = {
  id: true,
  name: true,
  age: true,
  gender: true,
  village: true,
  conditionCategory: true,
  facilityId: true,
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
  updatedAt: true,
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

async function hydrateRiskQueueItem(riskAssessment: {
  id: string;
  patientId: string;
  visitId: string;
  riskScore: number;
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  riskColor: "GREEN" | "YELLOW" | "RED";
  riskReasons: string[];
  referralSuggestion: "NOT_NEEDED" | "MAY_BE_CONSIDERED" | "URGENT_REVIEW_SUGGESTED";
  followUpSuggestion: string | null;
  insuranceSchemeReminder: string | null;
  source: "GEMINI" | "FALLBACK";
  createdAt: Date;
  updatedAt: Date;
  patient: typeof patientSelect extends object ? any : never;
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
    riskAssessment: {
      id: riskAssessment.id,
      patientId: riskAssessment.patientId,
      visitId: riskAssessment.visitId,
      riskScore: riskAssessment.riskScore,
      riskLevel: riskAssessment.riskLevel,
      riskColor: riskAssessment.riskColor,
      riskReasons: riskAssessment.riskReasons,
      referralSuggestion: riskAssessment.referralSuggestion,
      followUpSuggestion: riskAssessment.followUpSuggestion,
      insuranceSchemeReminder: riskAssessment.insuranceSchemeReminder,
      source: riskAssessment.source,
      createdAt: riskAssessment.createdAt,
      updatedAt: riskAssessment.updatedAt,
    },
    aiSummary: latestAiSummary,
    referralStatus: latestReferral?.status || null,
    latestReferral,
    insuranceSchemeStatus: insuranceStatusOrUnknown(latestInsuranceScheme),
    pendingTasks,
  };
}

export async function listDoctors() {
  return prisma.user.findMany({
    where: { role: "DOCTOR" },
    orderBy: { createdAt: "desc" },
    select: userSelect,
  });
}

export async function createDoctor(input: { name: string; email: string; phone?: string; facilityId: string }) {
  return prisma.user.create({
    data: { ...input, role: "DOCTOR" },
    select: userSelect,
  });
}

export async function updateDoctor(
  id: string,
  input: Partial<{ name: string; email: string; phone?: string; facilityId: string }>,
) {
  return prisma.user.update({
    where: { id },
    data: input,
    select: userSelect,
  });
}

export async function deleteDoctor(id: string) {
  await prisma.user.delete({ where: { id } });
  return { id };
}

export async function listDoctorHighRiskQueue() {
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

  const rows = await Promise.all(Array.from(latestByPatient.values()).map(hydrateRiskQueueItem));

  return rows.sort((a, b) => {
    const dateDifference =
      b.riskAssessment.createdAt.getTime() - a.riskAssessment.createdAt.getTime();

    if (dateDifference !== 0) {
      return dateDifference;
    }

    return b.riskAssessment.riskScore - a.riskAssessment.riskScore;
  });
}

export async function listDoctorPendingReviews() {
  const [pendingReferrals, unreviewedSummaries] = await Promise.all([
    prisma.referral.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      select: {
        ...referralSelect,
        patient: {
          select: patientSelect,
        },
        visit: {
          select: visitSelect,
        },
        riskAssessment: {
          select: riskAssessmentSelect,
        },
        aiSummary: {
          select: aiSummarySelect,
        },
      },
    }),
    prisma.aISummary.findMany({
      where: { reviewedByDoctor: false },
      orderBy: { generatedAt: "desc" },
      select: {
        ...aiSummarySelect,
        patient: {
          select: patientSelect,
        },
        visit: {
          select: visitSelect,
        },
        riskAssessment: {
          select: riskAssessmentSelect,
        },
      },
      take: 100,
    }),
  ]);

  const referralRows = await Promise.all(
    pendingReferrals.map(async (referral) => ({
      type: "REFERRAL_REVIEW" as const,
      patient: referral.patient,
      latestVisit: referral.visit,
      latestVitals: referral.visit.vitals[0] || null,
      riskAssessment: referral.riskAssessment,
      aiSummary: referral.aiSummary,
      referral,
      insuranceSchemeStatus: insuranceStatusOrUnknown(await getLatestInsuranceScheme(referral.patientId)),
      pendingTasks: await getPendingTasks(referral.patientId),
      createdAt: referral.createdAt,
    })),
  );

  const summaryRows = await Promise.all(
    unreviewedSummaries.map(async (summary) => ({
      type: "AI_SUMMARY_REVIEW" as const,
      patient: summary.patient,
      latestVisit: summary.visit,
      latestVitals: summary.visit.vitals[0] || null,
      riskAssessment: summary.riskAssessment,
      aiSummary: {
        id: summary.id,
        patientId: summary.patientId,
        visitId: summary.visitId,
        riskAssessmentId: summary.riskAssessmentId,
        summaryText: summary.summaryText,
        riskReasons: summary.riskReasons,
        possibleOutcomeSuggestion: summary.possibleOutcomeSuggestion,
        safetyDisclaimer: summary.safetyDisclaimer,
        source: summary.source,
        generatedAt: summary.generatedAt,
        reviewedByDoctor: summary.reviewedByDoctor,
        doctorFeedback: summary.doctorFeedback,
        createdAt: summary.createdAt,
        updatedAt: summary.updatedAt,
      },
      referral: await getLatestReferral(summary.patientId),
      insuranceSchemeStatus: insuranceStatusOrUnknown(await getLatestInsuranceScheme(summary.patientId)),
      pendingTasks: await getPendingTasks(summary.patientId),
      createdAt: summary.generatedAt,
    })),
  );

  return [...referralRows, ...summaryRows].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function getDoctorPatientSummary(patientId: string) {
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: patientSelect,
  });

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  const [latestVisit, riskAssessment, aiSummary, latestReferral, latestInsuranceScheme, pendingTasks] =
    await Promise.all([
      getLatestVisit(patientId),
      prisma.riskAssessment.findFirst({
        where: { patientId },
        orderBy: { createdAt: "desc" },
        select: riskAssessmentSelect,
      }),
      getLatestAiSummary(patientId),
      getLatestReferral(patientId),
      getLatestInsuranceScheme(patientId),
      getPendingTasks(patientId),
    ]);

  return {
    patient,
    latestVisit,
    latestVitals: latestVisit?.vitals[0] || null,
    symptoms: latestVisit?.symptoms || [],
    riskAssessment,
    aiSummary,
    riskReasons: riskAssessment?.riskReasons || aiSummary?.riskReasons || [],
    possibleOutcomeSuggestion: aiSummary?.possibleOutcomeSuggestion || null,
    referralSuggestion: riskAssessment?.referralSuggestion || null,
    insuranceSchemeStatus: insuranceStatusOrUnknown(latestInsuranceScheme),
    referralStatus: latestReferral?.status || null,
    latestReferral,
    pendingTasks,
  };
}
