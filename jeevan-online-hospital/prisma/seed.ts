import {
  ConditionCategory,
  EligibilityStatus,
  Gender,
  PrismaClient,
  ReferralStatus,
  ReferralSuggestion,
  RiskColor,
  RiskLevel,
  RiskSource,
  TaskPriority,
  TaskStatus,
  UserRole,
  VerificationStatus,
} from "@prisma/client";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "src", ".env") });

const prisma = new PrismaClient();

const now = new Date();

function daysFromNow(days: number) {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  return date;
}

function daysAgo(days: number) {
  return daysFromNow(-days);
}

async function clearDatabase() {
  await prisma.referral.deleteMany();
  await prisma.aISummary.deleteMany();
  await prisma.riskAssessment.deleteMany();
  await prisma.vital.deleteMany();
  await prisma.visit.deleteMany();
  await prisma.task.deleteMany();
  await prisma.insuranceScheme.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.user.deleteMany();
  await prisma.facility.deleteMany();
}

async function createPatientCase(input: {
  facilityId: string;
  healthWorkerId: string;
  doctorId: string;
  patient: {
    name: string;
    age: number;
    gender: Gender;
    village: string;
    phone: string;
    conditionCategory: ConditionCategory;
    createdAt?: Date;
  };
  visit: {
    visitDate: Date;
    symptoms: string[];
    notes: string;
  };
  vitals: {
    temperature?: number;
    systolicBp?: number;
    diastolicBp?: number;
    pulse?: number;
    spo2?: number;
    respiratoryRate?: number;
    weight?: number;
    muac?: number;
    glucose?: number;
  };
  risk: {
    riskScore: number;
    riskLevel: RiskLevel;
    riskColor: RiskColor;
    riskReasons: string[];
    referralSuggestion: ReferralSuggestion;
    followUpSuggestion: string;
    insuranceSchemeReminder: string;
  };
  ai: {
    summaryText: string;
    possibleOutcomeSuggestion: string;
    safetyDisclaimer?: string;
    reviewedByDoctor?: boolean;
    doctorFeedback?: string;
  };
  initialTask: {
    title: string;
    description: string;
    dueDate: Date;
    priority: TaskPriority;
    assignedToId?: string;
    status?: TaskStatus;
  };
  referral?: {
    status: ReferralStatus;
    reason: string;
    healthWorkerNotes: string;
    doctorNotes?: string;
    reviewedById?: string;
    followUpDate?: Date;
  };
  doctorFollowUpTask?: {
    title: string;
    description: string;
    dueDate: Date;
    priority: TaskPriority;
    assignedToId?: string;
  };
  insurance: {
    schemeName?: string;
    insuranceProvider?: string;
    policyOrCardNumber?: string;
    eligibilityStatus: EligibilityStatus;
    validityDate?: Date;
    verificationStatus: VerificationStatus;
    notes?: string;
  };
}) {
  const patient = await prisma.patient.create({
    data: {
      name: input.patient.name,
      age: input.patient.age,
      gender: input.patient.gender,
      village: input.patient.village,
      phone: input.patient.phone,
      conditionCategory: input.patient.conditionCategory,
      facilityId: input.facilityId,
      createdById: input.healthWorkerId,
      createdAt: input.patient.createdAt,
    },
  });

  const visit = await prisma.visit.create({
    data: {
      patientId: patient.id,
      healthWorkerId: input.healthWorkerId,
      visitDate: input.visit.visitDate,
      symptoms: input.visit.symptoms,
      notes: input.visit.notes,
    },
  });

  await prisma.vital.create({
    data: {
      visitId: visit.id,
      ...input.vitals,
    },
  });

  const riskAssessment = await prisma.riskAssessment.create({
    data: {
      patientId: patient.id,
      visitId: visit.id,
      source: RiskSource.GEMINI,
      riskScore: input.risk.riskScore,
      riskLevel: input.risk.riskLevel,
      riskColor: input.risk.riskColor,
      riskReasons: input.risk.riskReasons,
      referralSuggestion: input.risk.referralSuggestion,
      followUpSuggestion: input.risk.followUpSuggestion,
      insuranceSchemeReminder: input.risk.insuranceSchemeReminder,
    },
  });

  const aiSummary = await prisma.aISummary.create({
    data: {
      patientId: patient.id,
      visitId: visit.id,
      riskAssessmentId: riskAssessment.id,
      summaryText: input.ai.summaryText,
      riskReasons: input.risk.riskReasons,
      possibleOutcomeSuggestion: input.ai.possibleOutcomeSuggestion,
      safetyDisclaimer:
        input.ai.safetyDisclaimer ||
        "Gemini output is clinical decision support only. It is not a final diagnosis and requires doctor review.",
      source: RiskSource.GEMINI,
      generatedAt: new Date(),
      reviewedByDoctor: input.ai.reviewedByDoctor || false,
      doctorFeedback: input.ai.doctorFeedback,
    },
  });

  await prisma.task.create({
    data: {
      patientId: patient.id,
      assignedToId: input.initialTask.assignedToId || input.healthWorkerId,
      title: input.initialTask.title,
      description: input.initialTask.description,
      dueDate: input.initialTask.dueDate,
      priority: input.initialTask.priority,
      status: input.initialTask.status || TaskStatus.PENDING,
    },
  });

  let referral = null;
  if (input.referral) {
    referral = await prisma.referral.create({
      data: {
        patientId: patient.id,
        visitId: visit.id,
        riskAssessmentId: riskAssessment.id,
        aiSummaryId: aiSummary.id,
        requestedById: input.healthWorkerId,
        reviewedById: input.referral.reviewedById,
        status: input.referral.status,
        reason: input.referral.reason,
        healthWorkerNotes: input.referral.healthWorkerNotes,
        doctorNotes: input.referral.doctorNotes,
        followUpDate: input.referral.followUpDate,
      },
    });
  }

  let doctorFollowUpTask = null;
  if (input.doctorFollowUpTask) {
    doctorFollowUpTask = await prisma.task.create({
      data: {
        patientId: patient.id,
        assignedToId: input.doctorFollowUpTask.assignedToId || input.healthWorkerId,
        title: input.doctorFollowUpTask.title,
        description: input.doctorFollowUpTask.description,
        dueDate: input.doctorFollowUpTask.dueDate,
        priority: input.doctorFollowUpTask.priority,
        status: TaskStatus.PENDING,
      },
    });
  }

  const insuranceScheme = await prisma.insuranceScheme.create({
    data: {
      patientId: patient.id,
      ...input.insurance,
    },
  });

  return {
    patient,
    visit,
    riskAssessment,
    aiSummary,
    referral,
    doctorFollowUpTask,
    insuranceScheme,
  };
}

async function main() {
  await clearDatabase();

  const facility = await prisma.facility.create({
    data: {
      name: "Smart Community Health Centre",
      type: "CHC",
      district: "Pune",
      state: "Maharashtra",
    },
  });

  const healthWorker = await prisma.user.create({
    data: {
      name: "Anita Sharma",
      email: "health.worker@example.com",
      phone: "+919000000001",
      role: UserRole.HEALTH_WORKER,
      facilityId: facility.id,
    },
  });

  const doctor = await prisma.user.create({
    data: {
      name: "Dr. Rohan Mehta",
      email: "doctor@example.com",
      phone: "+919000000002",
      role: UserRole.DOCTOR,
      facilityId: facility.id,
    },
  });

  const pregnantCase = await createPatientCase({
    facilityId: facility.id,
    healthWorkerId: healthWorker.id,
    doctorId: doctor.id,
    patient: {
      name: "Sunita Jadhav",
      age: 28,
      gender: Gender.FEMALE,
      village: "Khed",
      phone: "+919000000101",
      conditionCategory: ConditionCategory.PREGNANCY,
    },
    visit: {
      visitDate: now,
      symptoms: ["severe headache", "blurred vision", "swelling feet"],
      notes:
        "Third trimester pregnancy. Health worker entered abnormal BP and danger symptoms before Gemini risk calculation.",
    },
    vitals: {
      temperature: 37.1,
      systolicBp: 162,
      diastolicBp: 106,
      pulse: 108,
      spo2: 97,
      respiratoryRate: 22,
      weight: 62,
    },
    risk: {
      riskScore: 9,
      riskLevel: RiskLevel.HIGH,
      riskColor: RiskColor.RED,
      riskReasons: [
        "Severe headache reported during pregnancy",
        "Blurred vision reported during pregnancy",
        "Systolic and diastolic blood pressure are elevated",
        "Pregnancy category increases urgency for doctor review",
      ],
      referralSuggestion: ReferralSuggestion.URGENT_REVIEW_SUGGESTED,
      followUpSuggestion: "Urgent doctor review suggested today. Referral may be considered by the doctor.",
      insuranceSchemeReminder:
        "Insurance or maternal scheme status is unknown or pending. Verify eligibility before referral paperwork.",
    },
    ai: {
      summaryText:
        "Gemini-style summary: pregnant patient with danger symptoms and elevated BP. This is a high-risk presentation requiring urgent doctor review.",
      possibleOutcomeSuggestion:
        "Possible outcome if care is delayed: maternal or fetal complications may worsen. Urgent doctor review and referral may be considered.",
      reviewedByDoctor: true,
      doctorFeedback: "Reviewed with referral approved for higher-level obstetric assessment.",
    },
    initialTask: {
      title: "Urgent doctor review for pregnancy danger signs",
      description:
        "Gemini marked RED priority. Prepare vitals, symptoms, AI summary, risk reasons, and scheme status for doctor review.",
      dueDate: now,
      priority: TaskPriority.HIGH,
      assignedToId: doctor.id,
    },
    referral: {
      status: ReferralStatus.APPROVED,
      reason: "Gemini suggested urgent review and referral may be considered for high-risk pregnancy.",
      healthWorkerNotes:
        "Abnormal BP, severe headache, blurred vision, and swelling feet entered by health worker.",
      reviewedById: doctor.id,
      doctorNotes: "Referral approved for higher-level obstetric evaluation. No automatic approval came from Gemini.",
      followUpDate: daysFromNow(1),
    },
    doctorFollowUpTask: {
      title: "Follow up approved obstetric referral",
      description:
        "Doctor approved referral. Confirm transport, referral slip, and scheme eligibility verification with family.",
      dueDate: daysFromNow(1),
      priority: TaskPriority.HIGH,
      assignedToId: healthWorker.id,
    },
    insurance: {
      schemeName: "Janani Suraksha Yojana",
      eligibilityStatus: EligibilityStatus.SCHEME_ELIGIBLE,
      verificationStatus: VerificationStatus.PENDING,
      notes: "Scheme likely eligible; documents still need verification.",
    },
  });

  const childCase = await createPatientCase({
    facilityId: facility.id,
    healthWorkerId: healthWorker.id,
    doctorId: doctor.id,
    patient: {
      name: "Aarav Patil",
      age: 4,
      gender: Gender.MALE,
      village: "Mulshi",
      phone: "+919000000102",
      conditionCategory: ConditionCategory.CHILD_PNEUMONIA,
    },
    visit: {
      visitDate: daysAgo(1),
      symptoms: ["cough", "fast breathing", "fever"],
      notes: "Child with fever, cough, fast breathing, and low oxygen saturation.",
    },
    vitals: {
      temperature: 38.6,
      pulse: 128,
      spo2: 93,
      respiratoryRate: 44,
      weight: 14,
    },
    risk: {
      riskScore: 8,
      riskLevel: RiskLevel.HIGH,
      riskColor: RiskColor.RED,
      riskReasons: ["Low oxygen saturation", "Fast breathing", "Fever with cough"],
      referralSuggestion: ReferralSuggestion.URGENT_REVIEW_SUGGESTED,
      followUpSuggestion: "Doctor review today and monitor oxygen saturation.",
      insuranceSchemeReminder: "Insurance or child health scheme status is unknown. Verify before referral paperwork.",
    },
    ai: {
      summaryText:
        "Gemini-style summary: child pneumonia risk with low SpO2, fever, and fast breathing. Doctor review is suggested.",
      possibleOutcomeSuggestion:
        "Possible respiratory worsening may occur without prompt doctor review. Referral may be considered.",
    },
    initialTask: {
      title: "Same-day pediatric review",
      description: "Notify doctor and counsel caregiver on warning signs.",
      dueDate: daysFromNow(0),
      priority: TaskPriority.HIGH,
      assignedToId: doctor.id,
    },
    referral: {
      status: ReferralStatus.PENDING,
      reason: "High-risk child pneumonia presentation with urgent review suggested.",
      healthWorkerNotes: "Caregiver reports fast breathing and fever since yesterday.",
    },
    insurance: {
      schemeName: "Child Health Benefit",
      eligibilityStatus: EligibilityStatus.UNKNOWN,
      verificationStatus: VerificationStatus.NOT_VERIFIED,
      notes: "Family does not have scheme details available during visit.",
    },
  });

  const chronicCase = await createPatientCase({
    facilityId: facility.id,
    healthWorkerId: healthWorker.id,
    doctorId: doctor.id,
    patient: {
      name: "Mahesh Kulkarni",
      age: 56,
      gender: Gender.MALE,
      village: "Hinjewadi",
      phone: "+919000000103",
      conditionCategory: ConditionCategory.DIABETES,
      createdAt: daysAgo(45),
    },
    visit: {
      visitDate: daysAgo(35),
      symptoms: ["fatigue", "increased thirst", "dizziness"],
      notes: "Known diabetes with high random glucose and hypertension history.",
    },
    vitals: {
      temperature: 36.9,
      systolicBp: 148,
      diastolicBp: 94,
      pulse: 92,
      spo2: 98,
      respiratoryRate: 18,
      weight: 78,
      glucose: 286,
    },
    risk: {
      riskScore: 6,
      riskLevel: RiskLevel.MEDIUM,
      riskColor: RiskColor.YELLOW,
      riskReasons: ["High glucose", "Elevated blood pressure", "Chronic disease history"],
      referralSuggestion: ReferralSuggestion.MAY_BE_CONSIDERED,
      followUpSuggestion: "Follow up within one week for glucose and BP review.",
      insuranceSchemeReminder: "Check chronic disease medicine coverage.",
    },
    ai: {
      summaryText:
        "Gemini-style summary: moderate-risk diabetes case with uncontrolled glucose and elevated BP.",
      possibleOutcomeSuggestion:
        "Possible worsening glycemic control or cardiovascular risk without timely follow-up.",
    },
    initialTask: {
      title: "Overdue diabetes and BP screening",
      description: "Arrange repeat glucose and BP screening; last visit is older than 30 days.",
      dueDate: daysAgo(5),
      priority: TaskPriority.MEDIUM,
      assignedToId: healthWorker.id,
    },
    referral: {
      status: ReferralStatus.REJECTED,
      reason: "Referral may be considered, but doctor review selected local follow-up first.",
      healthWorkerNotes: "Patient needs medication review and repeat glucose check.",
      reviewedById: doctor.id,
      doctorNotes: "Referral rejected for now. Repeat vitals and glucose, then review again.",
      followUpDate: daysFromNow(2),
    },
    doctorFollowUpTask: {
      title: "Repeat chronic disease screening",
      description: "Doctor requested repeat glucose and BP check before any further referral decision.",
      dueDate: daysFromNow(2),
      priority: TaskPriority.MEDIUM,
      assignedToId: healthWorker.id,
    },
    insurance: {
      insuranceProvider: "State Health Assurance",
      policyOrCardNumber: "SHA-123456",
      eligibilityStatus: EligibilityStatus.INSURED,
      validityDate: new Date("2027-03-31"),
      verificationStatus: VerificationStatus.VERIFIED,
      notes: "Card verified during registration.",
    },
  });

  const anemiaCase = await createPatientCase({
    facilityId: facility.id,
    healthWorkerId: healthWorker.id,
    doctorId: doctor.id,
    patient: {
      name: "Lata More",
      age: 34,
      gender: Gender.FEMALE,
      village: "Paud",
      phone: "+919000000104",
      conditionCategory: ConditionCategory.ANEMIA,
      createdAt: daysAgo(60),
    },
    visit: {
      visitDate: daysAgo(40),
      symptoms: ["fatigue", "dizziness"],
      notes: "Possible anemia follow-up pending. No recent screening visit.",
    },
    vitals: {
      temperature: 36.8,
      pulse: 96,
      spo2: 99,
      respiratoryRate: 18,
      weight: 49,
    },
    risk: {
      riskScore: 3,
      riskLevel: RiskLevel.LOW,
      riskColor: RiskColor.GREEN,
      riskReasons: ["Stable vitals", "No danger symptom entered"],
      referralSuggestion: ReferralSuggestion.NOT_NEEDED,
      followUpSuggestion: "Routine follow-up screening recommended.",
      insuranceSchemeReminder: "Check scheme status at next visit.",
    },
    ai: {
      summaryText: "Gemini-style summary: low-risk anemia follow-up with routine screening due.",
      possibleOutcomeSuggestion: "Symptoms may persist if routine follow-up is missed.",
    },
    initialTask: {
      title: "Overdue anemia screening",
      description: "Patient has no visit in the last 30 days. Schedule routine screening.",
      dueDate: daysAgo(3),
      priority: TaskPriority.LOW,
      assignedToId: healthWorker.id,
    },
    insurance: {
      eligibilityStatus: EligibilityStatus.UNKNOWN,
      verificationStatus: VerificationStatus.PENDING,
      notes: "Insurance or scheme status not yet captured.",
    },
  });

  console.log(
    JSON.stringify(
      {
        message: "Seed demo data created successfully",
        demoLoginUsers: {
          healthWorker: healthWorker.email,
          doctor: doctor.email,
        },
        facility: {
          id: facility.id,
          name: facility.name,
        },
        mvpPregnancyScenario: {
          patientId: pregnantCase.patient.id,
          visitId: pregnantCase.visit.id,
          riskAssessmentId: pregnantCase.riskAssessment.id,
          aiSummaryId: pregnantCase.aiSummary.id,
          referralId: pregnantCase.referral?.id,
          doctorFollowUpTaskId: pregnantCase.doctorFollowUpTask?.id,
          status: "APPROVED referral with follow-up task",
        },
        pendingReferralScenario: {
          patientId: childCase.patient.id,
          referralId: childCase.referral?.id,
          status: "PENDING doctor review",
        },
        chronicDiseaseScenario: {
          patientId: chronicCase.patient.id,
          referralId: chronicCase.referral?.id,
          status: "REJECTED referral with follow-up task",
        },
        overdueScreeningScenario: {
          patientId: anemiaCase.patient.id,
          status: "Overdue routine screening",
        },
      },
      null,
      2,
    ),
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
