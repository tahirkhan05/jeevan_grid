import { Prisma, RiskLevel, TaskPriority } from "@prisma/client";
import { prisma } from "../../lib/prisma";
import { generateClinicalAiAssessment } from "../ai/gemini.service";
import { GeminiClinicalPromptInput } from "../ai/geminiPromptBuilder";
import { GeminiClinicalOutput } from "../ai/geminiResponseValidator";
import { ApiError } from "../../utils/http";

export interface GeminiRiskCalculationInput {
  patientId: string;
  visitId: string;
}

export interface AiSummaryGenerationInput {
  patientId: string;
  visitId: string;
  riskAssessmentId: string;
}

const patientBasicSelect = {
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

function normalizeReminder(output: GeminiClinicalOutput, eligibilityStatus?: string | null) {
  const missingOrUnknown = !eligibilityStatus || eligibilityStatus === "UNKNOWN";

  if (missingOrUnknown) {
    return (
      output.insuranceSchemeReminder ||
      "Insurance or scheme status is unknown. Please verify eligibility with the patient or scheme desk."
    );
  }

  return output.insuranceSchemeReminder;
}

function addDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}

function taskPlanForRiskLevel(riskLevel: RiskLevel) {
  if (riskLevel === "HIGH") {
    return {
      title: "Urgent doctor review needed",
      priority: "HIGH" as TaskPriority,
      dueDate: new Date(),
    };
  }

  if (riskLevel === "MEDIUM") {
    return {
      title: "Schedule follow-up review",
      priority: "MEDIUM" as TaskPriority,
      dueDate: addDays(2),
    };
  }

  return {
    title: "Routine follow-up",
    priority: "LOW" as TaskPriority,
    dueDate: addDays(7),
  };
}

function buildPreviousVisitTrend(
  currentVisit: { symptoms: string[]; notes: string | null; vitals: Array<Prisma.VitalGetPayload<{ select: typeof vitalsSelect }>> },
  previousVisit:
    | {
        visitDate: Date;
        symptoms: string[];
        notes: string | null;
        vitals: Array<Prisma.VitalGetPayload<{ select: typeof vitalsSelect }>>;
      }
    | null,
) {
  if (!previousVisit) {
    return null;
  }

  const currentVitals = currentVisit.vitals[0];
  const previousVitals = previousVisit.vitals[0];
  const trendParts: string[] = [];

  if (previousVitals?.spo2 && currentVitals?.spo2) {
    trendParts.push(`SpO2 changed from ${previousVitals.spo2} to ${currentVitals.spo2}`);
  }

  if (previousVitals?.temperature && currentVitals?.temperature) {
    trendParts.push(`temperature changed from ${previousVitals.temperature} to ${currentVitals.temperature}`);
  }

  if (previousVitals?.systolicBp && currentVitals?.systolicBp) {
    trendParts.push(`systolic BP changed from ${previousVitals.systolicBp} to ${currentVitals.systolicBp}`);
  }

  if (previousVitals?.pulse && currentVitals?.pulse) {
    trendParts.push(`pulse changed from ${previousVitals.pulse} to ${currentVitals.pulse}`);
  }

  if (currentVisit.symptoms.length !== previousVisit.symptoms.length) {
    trendParts.push(
      `symptom count changed from ${previousVisit.symptoms.length} to ${currentVisit.symptoms.length}`,
    );
  }

  return trendParts.length > 0
    ? trendParts.join("; ")
    : `Previous visit on ${previousVisit.visitDate.toISOString()} is available, with no clear numeric trend detected.`;
}

function inferWorseningCondition(previousVisitTrend: string | null) {
  if (!previousVisitTrend) {
    return false;
  }

  return /changed from|symptom count changed/i.test(previousVisitTrend);
}

async function getClinicalContext(patientId: string, visitId: string) {
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: patientBasicSelect,
  });

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  const visit = await prisma.visit.findFirst({
    where: { id: visitId, patientId },
    select: visitSelect,
  });

  if (!visit) {
    throw new ApiError(404, "Visit not found for patient");
  }

  const previousVisit = await prisma.visit.findFirst({
    where: {
      patientId,
      id: { not: visitId },
      visitDate: { lt: visit.visitDate },
    },
    orderBy: { visitDate: "desc" },
    select: visitSelect,
  });

  const latestInsuranceScheme = await prisma.insuranceScheme.findFirst({
    where: { patientId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      eligibilityStatus: true,
      verificationStatus: true,
      schemeName: true,
      insuranceProvider: true,
      validityDate: true,
      notes: true,
      createdAt: true,
    },
  });

  const previousVisitTrend = buildPreviousVisitTrend(visit, previousVisit);
  const promptInput: GeminiClinicalPromptInput = {
    age: patient.age,
    gender: patient.gender,
    conditionCategory: patient.conditionCategory,
    symptoms: visit.symptoms,
    visitNotes: visit.notes,
    vitals: visit.vitals[0] || null,
    previousVisitTrend,
    worseningCondition: inferWorseningCondition(previousVisitTrend),
    insuranceStatus: latestInsuranceScheme
      ? {
          eligibilityStatus: latestInsuranceScheme.eligibilityStatus,
          verificationStatus: latestInsuranceScheme.verificationStatus,
        }
      : {
          eligibilityStatus: "UNKNOWN",
          verificationStatus: "PENDING",
        },
  };

  return {
    patient,
    visit,
    latestInsuranceScheme,
    promptInput,
  };
}

async function findTaskAssignee(patient: { facilityId: string }, visit: { healthWorkerId: string }) {
  const doctor = await prisma.user.findFirst({
    where: {
      facilityId: patient.facilityId,
      role: "DOCTOR",
    },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  return doctor?.id || visit.healthWorkerId;
}

async function saveAiSummaryFromOutput(
  input: AiSummaryGenerationInput,
  output: GeminiClinicalOutput,
) {
  return prisma.aISummary.create({
    data: {
      patientId: input.patientId,
      visitId: input.visitId,
      riskAssessmentId: input.riskAssessmentId,
      summaryText: output.summaryText,
      riskReasons: output.riskReasons,
      possibleOutcomeSuggestion: output.possibleOutcomeSuggestion,
      safetyDisclaimer: output.safetyDisclaimer,
      source: output.source,
      generatedAt: new Date(),
    },
    select: aiSummarySelect,
  });
}

export async function calculateGeminiRiskAssessment(input: GeminiRiskCalculationInput) {
  const context = await getClinicalContext(input.patientId, input.visitId);
  const aiResult = await generateClinicalAiAssessment(context.promptInput);
  const output = {
    ...aiResult.assessment,
    insuranceSchemeReminder: normalizeReminder(
      aiResult.assessment,
      context.latestInsuranceScheme?.eligibilityStatus,
    ),
  };

  const riskAssessment = await prisma.riskAssessment.create({
    data: {
      patientId: input.patientId,
      visitId: input.visitId,
      riskScore: output.riskScore,
      riskLevel: output.riskLevel,
      riskColor: output.riskColor,
      riskReasons: output.riskReasons,
      referralSuggestion: output.referralSuggestion,
      followUpSuggestion: output.followUpSuggestion,
      insuranceSchemeReminder: output.insuranceSchemeReminder,
      source: output.source,
    },
    select: riskAssessmentSelect,
  });

  const aiSummary = await saveAiSummaryFromOutput(
    {
      patientId: input.patientId,
      visitId: input.visitId,
      riskAssessmentId: riskAssessment.id,
    },
    output,
  );

  const taskPlan = taskPlanForRiskLevel(riskAssessment.riskLevel);
  const task = await prisma.task.create({
    data: {
      patientId: input.patientId,
      assignedToId: await findTaskAssignee(context.patient, context.visit),
      title: taskPlan.title,
      description: `${output.followUpSuggestion}\n\nAI safety note: ${output.safetyDisclaimer}`,
      dueDate: taskPlan.dueDate,
      priority: taskPlan.priority,
      status: "PENDING",
    },
    select: taskSelect,
  });

  return {
    riskAssessment,
    aiSummary,
    task,
    aiMeta: {
      usedFallback: aiResult.usedFallback,
      fallbackReason: aiResult.fallbackReason,
      validationWarnings: aiResult.validationWarnings || [],
    },
  };
}

export async function listHighRiskAssessments() {
  const highRiskAssessments = await prisma.riskAssessment.findMany({
    where: { riskLevel: "HIGH" },
    orderBy: [{ createdAt: "desc" }, { riskScore: "desc" }],
    select: {
      ...riskAssessmentSelect,
      patient: {
        select: patientBasicSelect,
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

  const rows = await Promise.all(
    Array.from(latestByPatient.values()).map(async (riskAssessment) => {
      const [latestAiSummary, latestInsuranceScheme, latestVisit, pendingTasks] = await Promise.all([
        prisma.aISummary.findFirst({
          where: { patientId: riskAssessment.patientId },
          orderBy: { generatedAt: "desc" },
          select: aiSummarySelect,
        }),
        prisma.insuranceScheme.findFirst({
          where: { patientId: riskAssessment.patientId },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            eligibilityStatus: true,
            verificationStatus: true,
            schemeName: true,
            insuranceProvider: true,
            validityDate: true,
            notes: true,
            createdAt: true,
          },
        }),
        prisma.visit.findFirst({
          where: { patientId: riskAssessment.patientId },
          orderBy: { visitDate: "desc" },
          select: visitSelect,
        }),
        prisma.task.findMany({
          where: {
            patientId: riskAssessment.patientId,
            status: { not: "COMPLETED" },
          },
          orderBy: { dueDate: "asc" },
          select: taskSelect,
        }),
      ]);
      const priorityRank = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      const sortedPendingTasks = pendingTasks.sort((a, b) => {
        const priorityDifference = priorityRank[b.priority] - priorityRank[a.priority];

        if (priorityDifference !== 0) {
          return priorityDifference;
        }

        return (a.dueDate?.getTime() || Number.MAX_SAFE_INTEGER) - (b.dueDate?.getTime() || Number.MAX_SAFE_INTEGER);
      });

      return {
        patient: riskAssessment.patient,
        latestRiskAssessment: {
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
        latestAiSummary,
        latestVisit,
        latestVitals: latestVisit?.vitals[0] || null,
        insuranceSchemeStatus: latestInsuranceScheme
          ? {
              eligibilityStatus: latestInsuranceScheme.eligibilityStatus,
              verificationStatus: latestInsuranceScheme.verificationStatus,
              schemeName: latestInsuranceScheme.schemeName,
              insuranceProvider: latestInsuranceScheme.insuranceProvider,
              validityDate: latestInsuranceScheme.validityDate,
              notes: latestInsuranceScheme.notes,
              createdAt: latestInsuranceScheme.createdAt,
            }
          : {
              eligibilityStatus: "UNKNOWN",
              verificationStatus: "PENDING",
            },
        pendingTasks: sortedPendingTasks,
      };
    }),
  );

  return rows.sort((a, b) => {
    const dateDifference =
      new Date(b.latestRiskAssessment.createdAt).getTime() -
      new Date(a.latestRiskAssessment.createdAt).getTime();

    if (dateDifference !== 0) {
      return dateDifference;
    }

    return b.latestRiskAssessment.riskScore - a.latestRiskAssessment.riskScore;
  });
}

export async function generateFreshAiSummary(input: AiSummaryGenerationInput) {
  const riskAssessment = await prisma.riskAssessment.findFirst({
    where: {
      id: input.riskAssessmentId,
      patientId: input.patientId,
      visitId: input.visitId,
    },
    select: riskAssessmentSelect,
  });

  if (!riskAssessment) {
    throw new ApiError(404, "Linked risk assessment not found for patient and visit");
  }

  const context = await getClinicalContext(input.patientId, input.visitId);
  const aiResult = await generateClinicalAiAssessment(context.promptInput);
  const output = {
    ...aiResult.assessment,
    insuranceSchemeReminder: normalizeReminder(
      aiResult.assessment,
      context.latestInsuranceScheme?.eligibilityStatus,
    ),
  };

  const aiSummary = await saveAiSummaryFromOutput(input, output);

  return {
    aiSummary,
    aiMeta: {
      usedFallback: aiResult.usedFallback,
      fallbackReason: aiResult.fallbackReason,
      validationWarnings: aiResult.validationWarnings || [],
    },
  };
}

export async function getLatestPatientAiSummary(patientId: string) {
  const patient = await prisma.patient.findUnique({
    where: { id: patientId },
    select: { id: true },
  });

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  const aiSummary = await prisma.aISummary.findFirst({
    where: { patientId },
    orderBy: { generatedAt: "desc" },
    select: {
      ...aiSummarySelect,
      riskAssessment: {
        select: riskAssessmentSelect,
      },
    },
  });

  if (!aiSummary) {
    throw new ApiError(404, "AI summary not found for patient");
  }

  return aiSummary;
}

export async function updateAiSummaryDoctorFeedback(
  id: string,
  input: { doctorFeedback?: string; reviewedByDoctor?: boolean },
) {
  const aiSummary = await prisma.aISummary.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!aiSummary) {
    throw new ApiError(404, "AI summary not found");
  }

  return prisma.aISummary.update({
    where: { id },
    data: {
      doctorFeedback: input.doctorFeedback,
      reviewedByDoctor: input.reviewedByDoctor,
    },
    select: aiSummarySelect,
  });
}
