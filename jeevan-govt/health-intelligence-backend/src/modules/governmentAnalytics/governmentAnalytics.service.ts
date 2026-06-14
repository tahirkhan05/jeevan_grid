import {
  ConditionCategory,
  GovernmentAlertType,
  PressureRisk,
  ReadinessStatus,
  ShortageRisk
} from "@prisma/client";
import { env } from "../../config/env";
import { prisma } from "../../lib/prisma";
import {
  DEMO_DISCLAIMER,
  DEMO_PATIENT_WARNING,
  READINESS_EXPLANATION,
  type GeminiReadinessInput,
  type HeatmapLayer,
  type HeatmapPoint,
  type ReadinessScoreInput
} from "./governmentAnalytics.types";
import { geminiRecommendationService } from "./geminiRecommendation.service";

const shouldUseDemoData = env.DEMO_MODE || env.USE_MOCK_GOVERNMENT_DATA;
const demoFilter = () => (shouldUseDemoData ? { isDemo: true } : {});
const supportedHeatmapLayers: HeatmapLayer[] = [
  "disease-risk",
  "outbreak",
  "maternal-child",
  "medicine-shortage",
  "readiness"
];

export const calculateReadinessScore = (input: ReadinessScoreInput) => {
  const score =
    input.diseasePressure +
    input.medicineShortage +
    input.ambulancePressure +
    input.doctorShortage;

  return Math.max(0, Math.min(100, Math.round(score)));
};

export const mapReadinessStatus = (score: number): ReadinessStatus => {
  if (score <= 25) return ReadinessStatus.STABLE;
  if (score <= 50) return ReadinessStatus.WATCH;
  if (score <= 75) return ReadinessStatus.HIGH_RISK;
  return ReadinessStatus.CRITICAL;
};

const scoreToRiskLevel = (score: number): HeatmapPoint["riskLevel"] => {
  if (score <= 25) return "LOW";
  if (score <= 50) return "MEDIUM";
  if (score <= 75) return "HIGH";
  return "CRITICAL";
};

const getDashboard = async () => {
  const [
    totalMockCalls,
    highRiskVillages,
    criticalReadinessZones,
    medicineShortageAlerts,
    ambulancePressureAlerts,
    doctorShortageAlerts,
    topAlerts,
    topReadinessZones
  ] = await Promise.all([
    prisma.callCase.count({ where: demoFilter() }),
    prisma.governmentAnalyticsSnapshot.count({
      where: { ...demoFilter(), status: { in: [ReadinessStatus.HIGH_RISK, ReadinessStatus.CRITICAL] } }
    }),
    prisma.governmentAnalyticsSnapshot.count({
      where: { ...demoFilter(), status: ReadinessStatus.CRITICAL }
    }),
    prisma.governmentAlert.count({
      where: { ...demoFilter(), alertType: GovernmentAlertType.MEDICINE_SHORTAGE }
    }),
    prisma.governmentAlert.count({
      where: { ...demoFilter(), alertType: GovernmentAlertType.AMBULANCE_PRESSURE }
    }),
    prisma.governmentAlert.count({
      where: { ...demoFilter(), alertType: GovernmentAlertType.DOCTOR_SHORTAGE }
    }),
    prisma.governmentAlert.findMany({
      where: demoFilter(),
      orderBy: { createdAt: "desc" },
      take: 5
    }),
    prisma.governmentAnalyticsSnapshot.findMany({
      where: demoFilter(),
      orderBy: { readinessScore: "desc" },
      take: 5
    })
  ]);

  return {
    demoMode: shouldUseDemoData,
    summary: {
      totalMockCalls,
      highRiskVillages,
      criticalReadinessZones,
      medicineShortageAlerts,
      ambulancePressureAlerts,
      doctorShortageAlerts
    },
    topAlerts,
    topReadinessZones,
    disclaimer: DEMO_DISCLAIMER
  };
};

const getHeatmap = async (layer: HeatmapLayer) => {
  const safeLayer = supportedHeatmapLayers.includes(layer) ? layer : "disease-risk";

  if (safeLayer === "medicine-shortage") {
    const resources = await prisma.pHCResource.findMany({
      where: demoFilter(),
      orderBy: { shortageRisk: "desc" }
    });
    const phcs = await prisma.pHC.findMany({
      where: {
        id: { in: resources.map((resource) => resource.phcId) },
        ...demoFilter()
      }
    });
    const phcById = new Map(phcs.map((phc) => [phc.id, phc]));

    return {
      layer: safeLayer,
      points: resources
        .map((resource): HeatmapPoint | undefined => {
          const phc = phcById.get(resource.phcId);
          if (!phc) return undefined;

          return {
            phcId: resource.phcId,
            district: phc.district,
            state: phc.state,
            latitude: phc.latitude,
            longitude: phc.longitude,
            riskLevel: resource.shortageRisk === ShortageRisk.HIGH ? "HIGH" : resource.shortageRisk,
            summary: `${resource.medicineName} stock ${resource.currentStock}, predicted 72h demand ${resource.predictedDemand72h}`,
            suggestedAction: "Review stock transfer or emergency procurement plan."
          };
        })
        .filter((point): point is HeatmapPoint => Boolean(point))
    };
  }

  const snapshots = await prisma.governmentAnalyticsSnapshot.findMany({
    where: demoFilter(),
    orderBy: { readinessScore: "desc" }
  });
  const villages = await prisma.village.findMany({
    where: {
      id: { in: snapshots.map((snapshot) => snapshot.villageId) },
      ...demoFilter()
    }
  });
  const villageById = new Map(villages.map((village) => [village.id, village]));

  return {
    layer: safeLayer,
    points: snapshots
      .map((snapshot): HeatmapPoint | undefined => {
        const village = villageById.get(snapshot.villageId);
        if (!village) return undefined;

        const score =
          safeLayer === "outbreak"
            ? snapshot.feverCalls + snapshot.respiratoryCalls
            : safeLayer === "maternal-child"
              ? snapshot.maternalRiskCalls + snapshot.malnutritionCalls
              : snapshot.readinessScore;

        return {
          villageId: snapshot.villageId,
          phcId: snapshot.phcId,
          villageName: village.name,
          district: village.district,
          state: village.state,
          latitude: village.latitude,
          longitude: village.longitude,
          riskLevel: scoreToRiskLevel(score),
          readinessScore: snapshot.readinessScore,
          status: snapshot.status,
          summary: `${safeLayer} signal score ${score}`,
          suggestedAction: "Monitor trends and prepare targeted local response."
        };
      })
      .filter((point): point is HeatmapPoint => Boolean(point))
  };
};

const getTrends = async () => {
  const [snapshots, distribution] = await Promise.all([
    prisma.governmentAnalyticsSnapshot.findMany({
      where: demoFilter(),
      orderBy: { date: "asc" },
      take: 30
    }),
    Promise.all(
      Object.values(ConditionCategory).map(async (conditionCategory) => ({
        conditionCategory,
        count: await prisma.callCase.count({
          where: { ...demoFilter(), conditionCategory }
        })
      }))
    )
  ]);

  return {
    diseaseTrends: snapshots,
    conditionDistribution: distribution
  };
};

const getReadinessScores = async () => {
  const items = await prisma.governmentAnalyticsSnapshot.findMany({
    where: demoFilter(),
    orderBy: { readinessScore: "desc" }
  });

  return {
    items,
    explanation: READINESS_EXPLANATION
  };
};

const getMedicineDemand = async () => {
  const items = await prisma.pHCResource.findMany({
    where: demoFilter(),
    orderBy: [{ shortageRisk: "desc" }, { predictedDemand72h: "desc" }]
  });

  return { items };
};

const getAmbulancePressure = async () => {
  const items = await prisma.ambulanceAvailability.findMany({
    where: demoFilter(),
    orderBy: [{ pressureRisk: "desc" }, { emergencyCalls7d: "desc" }]
  });

  return { items };
};

const getDoctorShortage = async () => {
  const items = await prisma.doctorAvailability.findMany({
    where: demoFilter(),
    orderBy: [{ shortageRisk: "desc" }, { nearestSpecialistKm: "desc" }]
  });

  return { items };
};

const getAlerts = async () => {
  const alerts = await prisma.governmentAlert.findMany({
    where: demoFilter(),
    orderBy: { createdAt: "desc" }
  });

  return { alerts };
};

const getCaseDrilldown = async (areaId?: string) => {
  if (!areaId) {
    return {
      demoWarning: DEMO_PATIENT_WARNING,
      cases: []
    };
  }

  const cases = await prisma.callCase.findMany({
    where: {
      ...demoFilter(),
      OR: [{ villageId: areaId }, { phcId: areaId }]
    },
    orderBy: { createdAt: "desc" }
  });

  return {
    demoWarning: DEMO_PATIENT_WARNING,
    cases
  };
};

const analyzeReadinessWithGemini = async (input: GeminiReadinessInput) => {
  return geminiRecommendationService.analyzeReadiness(input);
};

export const governmentAnalyticsService = {
  calculateReadinessScore,
  mapReadinessStatus,
  analyzeReadinessWithGemini,
  getDashboard,
  getHeatmap,
  getTrends,
  getReadinessScores,
  getMedicineDemand,
  getAmbulancePressure,
  getDoctorShortage,
  getAlerts,
  getCaseDrilldown
};
