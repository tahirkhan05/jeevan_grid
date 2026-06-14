import { ReferralStatus, TaskPriority } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../utils/http";
import {
  ReferralCreateInput,
  ReferralDoctorActionInput,
  ReferralMoreInfoInput,
  ReferralRejectInput,
} from "./referral.schema";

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
  role: true,
  facilityId: true,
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
  requestedBy: {
    select: userSelect,
  },
  reviewedBy: {
    select: userSelect,
  },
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

function formatReferral(referral: any, insuranceScheme: Awaited<ReturnType<typeof getLatestInsuranceScheme>>) {
  return {
    ...referral,
    latestVitals: referral.visit?.vitals?.[0] || null,
    insuranceSchemeStatus: insuranceStatusOrUnknown(insuranceScheme),
  };
}

async function getLatestInsuranceScheme(patientId: string) {
  return prisma.insuranceScheme.findFirst({
    where: { patientId },
    orderBy: { createdAt: "desc" },
    select: insuranceSchemeSelect,
  });
}

async function requireDoctor(userId: string) {
  const doctor = await prisma.user.findUnique({
    where: { id: userId },
    select: userSelect,
  });

  if (!doctor) {
    throw new ApiError(404, "Doctor not found");
  }

  if (doctor.role !== "DOCTOR") {
    throw new ApiError(403, "Only doctors can perform this referral action");
  }

  return doctor;
}

async function requireHealthWorker(userId: string) {
  const healthWorker = await prisma.user.findUnique({
    where: { id: userId },
    select: userSelect,
  });

  if (!healthWorker) {
    throw new ApiError(404, "Health worker not found");
  }

  if (healthWorker.role !== "HEALTH_WORKER") {
    throw new ApiError(403, "Only health workers can create referral requests");
  }

  return healthWorker;
}

async function getReferral(id: string) {
  const referral = await prisma.referral.findUnique({
    where: { id },
    select: referralSelect,
  });

  if (!referral) {
    throw new ApiError(404, "Referral not found");
  }

  return referral;
}

async function resolveReferralClinicalLinks(input: ReferralCreateInput) {
  const patient = await prisma.patient.findUnique({
    where: { id: input.patientId },
    select: patientSelect,
  });

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  const visit = input.visitId
    ? await prisma.visit.findFirst({
        where: { id: input.visitId, patientId: input.patientId },
        select: visitSelect,
      })
    : await prisma.visit.findFirst({
        where: { patientId: input.patientId },
        orderBy: { visitDate: "desc" },
        select: visitSelect,
      });

  if (!visit) {
    throw new ApiError(404, "Visit not found for patient");
  }

  const riskAssessment = input.riskAssessmentId
    ? await prisma.riskAssessment.findFirst({
        where: {
          id: input.riskAssessmentId,
          patientId: input.patientId,
          visitId: visit.id,
        },
        select: riskAssessmentSelect,
      })
    : await prisma.riskAssessment.findFirst({
        where: {
          patientId: input.patientId,
          visitId: visit.id,
        },
        orderBy: { createdAt: "desc" },
        select: riskAssessmentSelect,
      });

  if (!riskAssessment) {
    throw new ApiError(404, "Risk assessment not found for referral");
  }

  const aiSummary = input.aiSummaryId
    ? await prisma.aISummary.findFirst({
        where: {
          id: input.aiSummaryId,
          patientId: input.patientId,
          visitId: visit.id,
          riskAssessmentId: riskAssessment.id,
        },
        select: aiSummarySelect,
      })
    : await prisma.aISummary.findFirst({
        where: {
          patientId: input.patientId,
          visitId: visit.id,
          riskAssessmentId: riskAssessment.id,
        },
        orderBy: { generatedAt: "desc" },
        select: aiSummarySelect,
      });

  if (!aiSummary) {
    throw new ApiError(404, "AI summary not found for referral");
  }

  if (riskAssessment.riskLevel !== "HIGH" && riskAssessment.referralSuggestion === "NOT_NEEDED") {
    throw new ApiError(400, "Referral can be requested only when risk or AI suggestion indicates referral may be considered");
  }

  return {
    patient,
    visit,
    riskAssessment,
    aiSummary,
  };
}

async function createFollowUpTask(params: {
  patientId: string;
  assignedToId: string;
  title: string;
  description: string;
  dueDate?: string;
  priority: TaskPriority;
}) {
  if (!params.dueDate) {
    return null;
  }

  return prisma.task.create({
    data: {
      patientId: params.patientId,
      assignedToId: params.assignedToId,
      title: params.title,
      description: params.description,
      dueDate: new Date(params.dueDate),
      priority: params.priority,
      status: "PENDING",
    },
    select: taskSelect,
  });
}

export async function createReferralRequest(input: ReferralCreateInput) {
  await requireHealthWorker(input.requestedById);
  const links = await resolveReferralClinicalLinks(input);

  const referral = await prisma.referral.create({
    data: {
      patientId: links.patient.id,
      visitId: links.visit.id,
      riskAssessmentId: links.riskAssessment.id,
      aiSummaryId: links.aiSummary.id,
      requestedById: input.requestedById,
      status: "PENDING",
      reason: input.reason,
      healthWorkerNotes: input.healthWorkerNotes,
    },
    select: referralSelect,
  });

  const insuranceScheme = await getLatestInsuranceScheme(referral.patientId);
  return formatReferral(referral, insuranceScheme);
}

export async function listPendingReferrals() {
  const referrals = await prisma.referral.findMany({
    where: { status: "PENDING" },
    orderBy: [{ createdAt: "desc" }],
    select: referralSelect,
  });

  return Promise.all(
    referrals.map(async (referral) => formatReferral(referral, await getLatestInsuranceScheme(referral.patientId))),
  );
}

export async function getReferralDetails(id: string) {
  const referral = await getReferral(id);
  return formatReferral(referral, await getLatestInsuranceScheme(referral.patientId));
}

async function updateReferralStatus(
  id: string,
  status: ReferralStatus,
  input: ReferralDoctorActionInput,
  options?: {
    taskTitle?: string;
    taskDescription?: string;
    taskPriority?: TaskPriority;
  },
) {
  await requireDoctor(input.reviewedById);
  const existing = await getReferral(id);

  if (existing.status !== "PENDING" && existing.status !== "MORE_INFO_REQUESTED") {
    throw new ApiError(400, "Only pending or more-info referrals can be updated by doctor action");
  }

  const referral = await prisma.referral.update({
    where: { id },
    data: {
      status,
      reviewedById: input.reviewedById,
      doctorNotes: input.doctorNotes,
      followUpDate: input.followUpDate ? new Date(input.followUpDate) : undefined,
    },
    select: referralSelect,
  });

  const task = await createFollowUpTask({
    patientId: referral.patientId,
    assignedToId: referral.requestedById,
    title: options?.taskTitle || "Referral follow-up",
    description: options?.taskDescription || input.doctorNotes || "Follow up on referral decision.",
    dueDate: input.followUpDate,
    priority: options?.taskPriority || "MEDIUM",
  });

  return {
    referral: formatReferral(referral, await getLatestInsuranceScheme(referral.patientId)),
    task,
  };
}

export async function approveReferral(id: string, input: ReferralDoctorActionInput) {
  return updateReferralStatus(id, "APPROVED", input, {
    taskTitle: "Follow up approved referral",
    taskDescription: input.doctorNotes || "Doctor approved referral. Coordinate next care step with the patient.",
    taskPriority: "HIGH",
  });
}

export async function rejectReferral(id: string, input: ReferralRejectInput) {
  return updateReferralStatus(
    id,
    "REJECTED",
    {
      reviewedById: input.reviewedById,
      doctorNotes: input.doctorNotes
        ? `${input.rejectionReason}\n\nDoctor notes: ${input.doctorNotes}`
        : input.rejectionReason,
      followUpDate: input.followUpDate,
    },
    {
      taskTitle: "Follow up rejected referral",
      taskDescription: input.rejectionReason,
      taskPriority: "LOW",
    },
  );
}

export async function requestMoreReferralInfo(id: string, input: ReferralMoreInfoInput) {
  return updateReferralStatus(id, "MORE_INFO_REQUESTED", input, {
    taskTitle: "Collect more referral information",
    taskDescription: input.doctorNotes,
    taskPriority: "MEDIUM",
  });
}
