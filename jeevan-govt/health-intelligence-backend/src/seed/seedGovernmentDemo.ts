import {
  AmbulanceAvailability,
  CallCase,
  ConditionCategory,
  DoctorAvailability,
  Gender,
  GovernmentAlert,
  GovernmentAlertSeverity,
  GovernmentAlertType,
  GovernmentAnalyticsSnapshot,
  Patient,
  PHC,
  PHCResource,
  PressureRisk,
  PrismaClient,
  ReadinessStatus,
  RiskLevel,
  Role,
  ShortageRisk,
  User,
  Village
} from "@prisma/client";

const prisma = new PrismaClient();

const conditionSymptoms: Record<ConditionCategory, string[]> = {
  FEVER: ["fever", "body pain", "weakness"],
  DIABETES: ["high sugar", "fatigue", "frequent urination"],
  HYPERTENSION: ["headache", "dizziness", "high bp"],
  MATERNAL_RISK: ["pregnancy risk", "swelling", "weakness"],
  MALNUTRITION: ["low weight", "poor appetite", "fatigue"],
  RESPIRATORY: ["cough", "breathing difficulty", "fever"]
};

const states = ["Demo Pradesh", "Swasthya State", "Arogya Pradesh"];
const districts = [
  "North Demo District",
  "South Demo District",
  "East Demo District",
  "West Demo District",
  "Central Demo District",
  "River Demo District"
];

const dateDaysAgo = (daysAgo: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(9, 0, 0, 0);
  return date;
};

const pad = (value: number) => value.toString().padStart(3, "0");

const calculateStatus = (score: number): ReadinessStatus => {
  if (score <= 25) return ReadinessStatus.STABLE;
  if (score <= 50) return ReadinessStatus.WATCH;
  if (score <= 75) return ReadinessStatus.HIGH_RISK;
  return ReadinessStatus.CRITICAL;
};

const weightedConditionForVillage = (villageIndex: number, patientIndex: number): ConditionCategory => {
  if (villageIndex === 0) return patientIndex % 10 < 7 ? ConditionCategory.FEVER : ConditionCategory.RESPIRATORY;
  if (villageIndex === 1) {
    return patientIndex % 2 === 0 ? ConditionCategory.DIABETES : ConditionCategory.HYPERTENSION;
  }
  if (villageIndex === 2) return patientIndex % 10 < 6 ? ConditionCategory.MATERNAL_RISK : ConditionCategory.FEVER;
  if (villageIndex === 3) return patientIndex % 10 < 7 ? ConditionCategory.MALNUTRITION : ConditionCategory.FEVER;
  if (villageIndex === 4) return patientIndex % 10 < 7 ? ConditionCategory.RESPIRATORY : ConditionCategory.FEVER;

  const categories = Object.values(ConditionCategory);
  return categories[patientIndex % categories.length];
};

const riskForCondition = (conditionCategory: ConditionCategory, index: number): RiskLevel => {
  if (
    conditionCategory === ConditionCategory.MATERNAL_RISK ||
    conditionCategory === ConditionCategory.RESPIRATORY
  ) {
    return index % 3 === 0 ? RiskLevel.RED : RiskLevel.ORANGE;
  }
  if (conditionCategory === ConditionCategory.FEVER && index % 4 === 0) return RiskLevel.ORANGE;
  if (conditionCategory === ConditionCategory.MALNUTRITION && index % 3 === 0) return RiskLevel.ORANGE;
  return index % 5 === 0 ? RiskLevel.YELLOW : RiskLevel.GREEN;
};

const deleteDemoData = async () => {
  const deleted = {
    governmentAlerts: await prisma.governmentAlert.deleteMany({ where: { isDemo: true } }),
    governmentAnalyticsSnapshots: await prisma.governmentAnalyticsSnapshot.deleteMany({
      where: { isDemo: true }
    }),
    ambulanceAvailability: await prisma.ambulanceAvailability.deleteMany({ where: { isDemo: true } }),
    doctorAvailability: await prisma.doctorAvailability.deleteMany({ where: { isDemo: true } }),
    phcResources: await prisma.pHCResource.deleteMany({ where: { isDemo: true } }),
    callCases: await prisma.callCase.deleteMany({ where: { isDemo: true } }),
    patients: await prisma.patient.deleteMany({ where: { isDemo: true } }),
    villages: await prisma.village.deleteMany({ where: { isDemo: true } }),
    phcs: await prisma.pHC.deleteMany({ where: { isDemo: true } }),
    users: await prisma.user.deleteMany({ where: { isDemo: true } })
  };

  console.log("Deleted demo records only:", Object.fromEntries(
    Object.entries(deleted).map(([key, value]) => [key, value.count])
  ));
};

const createUsers = async (): Promise<User[]> => {
  return Promise.all([
    prisma.user.create({
      data: {
        name: "Demo Agent",
        email: "demo.agent@example.test",
        role: Role.AGENT,
        isDemo: true
      }
    }),
    prisma.user.create({
      data: {
        name: "Demo Doctor",
        email: "demo.doctor@example.test",
        role: Role.DOCTOR,
        isDemo: true
      }
    }),
    prisma.user.create({
      data: {
        name: "Demo Government Officer",
        email: "demo.government@example.test",
        role: Role.GOVERNMENT_OFFICER,
        isDemo: true
      }
    }),
    prisma.user.create({
      data: {
        name: "Demo Patient User",
        email: "demo.patient@example.test",
        role: Role.PATIENT,
        isDemo: true
      }
    })
  ]);
};

const createPhcs = async (): Promise<PHC[]> => {
  const phcNames = ["PHC A", "PHC B", "PHC C", "PHC D", "PHC E"];

  return Promise.all(
    phcNames.map((name, index) =>
      prisma.pHC.create({
        data: {
          name,
          district: districts[index],
          state: states[index % states.length],
          latitude: 22.7 + index * 0.18,
          longitude: 78.8 + index * 0.22,
          isDemo: true
        }
      })
    )
  );
};

const createVillages = async (phcs: PHC[]): Promise<Village[]> => {
  const villageNames = Array.from({ length: 20 }, (_, index) => `Village ${String.fromCharCode(65 + index)}`);

  return Promise.all(
    villageNames.map((name, index) => {
      const phc = phcs[index % phcs.length];

      return prisma.village.create({
        data: {
          name,
          district: districts[index % districts.length],
          state: states[index % states.length],
          latitude: 22.45 + index * 0.04,
          longitude: 78.55 + index * 0.05,
          population: 1800 + index * 125,
          phcId: phc.id,
          isDemo: true
        }
      });
    })
  );
};

const createPatientsAndCalls = async (
  villages: Village[],
  users: User[]
): Promise<{ patients: Patient[]; callCases: CallCase[] }> => {
  const agent = users.find((user) => user.role === Role.AGENT);
  const patients: Patient[] = [];
  const callCases: CallCase[] = [];

  for (let index = 1; index <= 800; index += 1) {
    const villageIndex = (index - 1) % villages.length;
    const village = villages[villageIndex];
    const conditionCategory = weightedConditionForVillage(villageIndex, index);
    const riskLevel = riskForCondition(conditionCategory, index);
    const isEmergency = riskLevel === RiskLevel.RED || index % 11 === 0;

    const patient = await prisma.patient.create({
      data: {
        name: `Demo Patient ${pad(index)}`,
        phone: `900000${index.toString().padStart(4, "0")}`,
        aadhaarLast4: index.toString().padStart(4, "0").slice(-4),
        age: 18 + (index % 62),
        gender: index % 3 === 0 ? Gender.OTHER : index % 2 === 0 ? Gender.FEMALE : Gender.MALE,
        villageId: village.id,
        addressText: `Demo Address, ${village.name}`,
        consentGiven: true,
        isDemo: true
      }
    });

    const callCase = await prisma.callCase.create({
      data: {
        patientId: patient.id,
        agentId: agent?.id,
        villageId: village.id,
        phcId: village.phcId,
        symptoms: conditionSymptoms[conditionCategory],
        conditionCategory,
        riskLevel,
        emergency: isEmergency,
        referredToDoctor: riskLevel === RiskLevel.ORANGE || riskLevel === RiskLevel.RED || index % 8 === 0,
        doctorNotes: index % 17 === 0 ? "Demo doctor note: follow up advised." : undefined,
        medicineNeedCategory:
          conditionCategory === ConditionCategory.FEVER || conditionCategory === ConditionCategory.RESPIRATORY
            ? "PARACETAMOL_ORS"
            : undefined,
        followUpNeeded: riskLevel !== RiskLevel.GREEN,
        isDemo: true,
        createdAt: dateDaysAgo(index % 14)
      }
    });

    patients.push(patient);
    callCases.push(callCase);
  }

  return { patients, callCases };
};

const createResources = async (
  phcs: PHC[]
): Promise<{
  resources: PHCResource[];
  ambulances: AmbulanceAvailability[];
  doctors: DoctorAvailability[];
}> => {
  const resources: PHCResource[] = [];
  const ambulances: AmbulanceAvailability[] = [];
  const doctors: DoctorAvailability[] = [];

  for (const [index, phc] of phcs.entries()) {
    resources.push(
      await prisma.pHCResource.create({
        data: {
          phcId: phc.id,
          medicineName: "ORS",
          currentStock: index === 0 ? 40 : 120 + index * 20,
          predictedDemand72h: index === 0 ? 95 : 85 + index * 12,
          shortageRisk: index === 0 ? ShortageRisk.HIGH : index === 1 ? ShortageRisk.MEDIUM : ShortageRisk.LOW,
          isDemo: true
        }
      })
    );

    resources.push(
      await prisma.pHCResource.create({
        data: {
          phcId: phc.id,
          medicineName: "Paracetamol",
          currentStock: index === 0 ? 55 : 140 + index * 18,
          predictedDemand72h: index === 0 ? 120 : 90 + index * 11,
          shortageRisk: index === 0 ? ShortageRisk.HIGH : index === 2 ? ShortageRisk.MEDIUM : ShortageRisk.LOW,
          isDemo: true
        }
      })
    );

    ambulances.push(
      await prisma.ambulanceAvailability.create({
        data: {
          phcId: phc.id,
          availableAmbulances: index === 0 ? 1 : 2 + (index % 2),
          emergencyCalls7d: index === 0 ? 52 : 16 + index * 4,
          pressureRisk: index === 0 ? PressureRisk.CRITICAL : index === 1 ? PressureRisk.HIGH : PressureRisk.LOW,
          isDemo: true
        }
      })
    );

    doctors.push(
      await prisma.doctorAvailability.create({
        data: {
          phcId: phc.id,
          doctorType: "General Physician",
          availableCount: index === 0 ? 2 : 3 + index,
          nearestSpecialistKm: 12 + index * 4,
          shortageRisk: index === 0 ? ShortageRisk.MEDIUM : ShortageRisk.LOW,
          isDemo: true
        }
      })
    );

    doctors.push(
      await prisma.doctorAvailability.create({
        data: {
          phcId: phc.id,
          doctorType: "Gynecologist",
          availableCount: index === 2 ? 0 : 1,
          nearestSpecialistKm: index === 2 ? 42 : 18 + index * 5,
          shortageRisk: index === 2 ? ShortageRisk.HIGH : ShortageRisk.MEDIUM,
          isDemo: true
        }
      })
    );
  }

  return { resources, ambulances, doctors };
};

const createSnapshots = async (villages: Village[]): Promise<GovernmentAnalyticsSnapshot[]> => {
  const snapshots: GovernmentAnalyticsSnapshot[] = [];

  for (let day = 13; day >= 0; day -= 1) {
    for (const [index, village] of villages.entries()) {
      const isLatestVillageA = day === 0 && index === 0;
      const feverTrendForVillageA = index === 0 ? 8 + (13 - day) * 3 : 2 + ((index + day) % 7);
      const feverCalls = isLatestVillageA ? 42 : feverTrendForVillageA;
      const diabetesCalls = index === 1 ? 18 + (day % 3) : 2 + ((index + day) % 4);
      const hypertensionCalls = index === 1 ? 15 + (day % 4) : 1 + ((index + day) % 5);
      const maternalRiskCalls = index === 2 ? 11 + (day % 2) : (index + day) % 3;
      const malnutritionCalls = index === 3 ? 8 + (day % 3) : (index + day) % 2;
      const respiratoryCalls = index === 4 ? 21 + (day % 4) : 3 + ((index + day) % 5);
      const emergencyCalls = isLatestVillageA ? 14 : index === 0 ? 7 + (13 - day) : 1 + ((index + day) % 5);

      const diseasePressureScore = isLatestVillageA ? 35 : Math.min(35, feverCalls + respiratoryCalls);
      const medicineShortageScore = index === 0 ? 22 : index === 4 ? 12 : 6;
      const ambulancePressureScore = index === 0 ? 15 : index === 2 ? 10 : 5;
      const doctorShortageScore = index === 0 ? 12 : index === 2 ? 24 : 7;
      const readinessScore = isLatestVillageA
        ? 84
        : Math.min(
            100,
            diseasePressureScore + medicineShortageScore + ambulancePressureScore + doctorShortageScore
          );

      snapshots.push(
        await prisma.governmentAnalyticsSnapshot.create({
          data: {
            villageId: village.id,
            phcId: village.phcId,
            date: dateDaysAgo(day),
            feverCalls,
            diabetesCalls,
            hypertensionCalls,
            maternalRiskCalls,
            malnutritionCalls,
            respiratoryCalls,
            emergencyCalls,
            diseasePressureScore,
            medicineShortageScore,
            ambulancePressureScore,
            doctorShortageScore,
            readinessScore,
            status: calculateStatus(readinessScore),
            isDemo: true
          }
        })
      );
    }
  }

  return snapshots;
};

const createAlerts = async (villages: Village[], phcs: PHC[]): Promise<GovernmentAlert[]> => {
  const alertData = [
    {
      alertType: GovernmentAlertType.READINESS_CRITICAL,
      severity: GovernmentAlertSeverity.RED,
      areaName: "Village A Cluster",
      villageId: villages[0].id,
      phcId: villages[0].phcId,
      summary: "Village A Cluster has readiness score 84/100 and status CRITICAL.",
      reason: "Fever calls are rising sharply while ORS/paracetamol stock and ambulance coverage are weak.",
      predictedImpact: "The PHC may face medicine shortage and emergency transport delays within 72 hours.",
      suggestedAction: "Move ORS/paracetamol stock, assign one ambulance, and schedule doctor camp within 48 hours.",
      timeline: "Within 48 hours",
      responsibleUnit: "District Health Officer and PHC Medical Officer",
      isGeminiGenerated: false
    },
    {
      alertType: GovernmentAlertType.DISEASE_RISE,
      severity: GovernmentAlertSeverity.ORANGE,
      areaName: "Village A",
      villageId: villages[0].id,
      phcId: villages[0].phcId,
      summary: "Fever calls are rising sharply over the last 5 days.",
      reason: "Daily fever call counts show a persistent upward trend.",
      predictedImpact: "Local outpatient demand may rise over the next 72 hours.",
      suggestedAction: "Increase fever clinic hours and monitor respiratory symptoms.",
      timeline: "Within 24 hours",
      responsibleUnit: "PHC Medical Officer",
      isGeminiGenerated: false
    },
    {
      alertType: GovernmentAlertType.MEDICINE_SHORTAGE,
      severity: GovernmentAlertSeverity.RED,
      areaName: "PHC A",
      phcId: phcs[0].id,
      summary: "PHC A has ORS and paracetamol shortage risk.",
      reason: "Predicted demand exceeds available stock for the next 72 hours.",
      predictedImpact: "Fever and dehydration treatment supplies may be insufficient.",
      suggestedAction: "Transfer stock from nearby PHCs and trigger emergency procurement.",
      timeline: "Within 24 hours",
      responsibleUnit: "District Pharmacy Unit",
      isGeminiGenerated: false
    },
    {
      alertType: GovernmentAlertType.AMBULANCE_PRESSURE,
      severity: GovernmentAlertSeverity.RED,
      areaName: "PHC A",
      phcId: phcs[0].id,
      summary: "PHC A ambulance coverage is under critical pressure.",
      reason: "Emergency calls are high while only one ambulance is available.",
      predictedImpact: "Emergency transport delays may increase.",
      suggestedAction: "Assign one additional ambulance to PHC A.",
      timeline: "Within 24 hours",
      responsibleUnit: "District Emergency Response Unit",
      isGeminiGenerated: false
    },
    {
      alertType: GovernmentAlertType.DOCTOR_SHORTAGE,
      severity: GovernmentAlertSeverity.ORANGE,
      areaName: districts[2],
      phcId: phcs[2].id,
      summary: "Gynecology doctor shortage detected in one district.",
      reason: "Nearest gynecologist is 42 km away for high-risk pregnancy calls.",
      predictedImpact: "Maternal referral delays may increase.",
      suggestedAction: "Schedule gynecology camp and teleconsultation slots.",
      timeline: "Within 48 hours",
      responsibleUnit: "District Health Officer",
      isGeminiGenerated: false
    }
  ];

  return Promise.all(
    alertData.map((alert) =>
      prisma.governmentAlert.create({
        data: {
          ...alert,
          isDemo: true
        }
      })
    )
  );
};

const main = async () => {
  await deleteDemoData();

  const users = await createUsers();
  const phcs = await createPhcs();
  const villages = await createVillages(phcs);
  const { patients, callCases } = await createPatientsAndCalls(villages, users);
  const { resources, ambulances, doctors } = await createResources(phcs);
  const snapshots = await createSnapshots(villages);
  const alerts = await createAlerts(villages, phcs);

  console.log("Created demo records:", {
    users: users.length,
    states: states.length,
    districts: districts.length,
    phcs: phcs.length,
    villages: villages.length,
    patients: patients.length,
    callCases: callCases.length,
    phcResources: resources.length,
    ambulanceAvailability: ambulances.length,
    doctorAvailability: doctors.length,
    governmentAnalyticsSnapshots: snapshots.length,
    governmentAlerts: alerts.length
  });
};

main()
  .catch((error) => {
    console.error("Government demo seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
