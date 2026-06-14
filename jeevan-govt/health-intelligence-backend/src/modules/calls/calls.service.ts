import { prisma } from "../../lib/prisma";
import { env } from "../../config/env";
import type { CreateCallCaseInput } from "./calls.validation";

const demoFilter = () => (env.DEMO_MODE ? { isDemo: true } : {});

const listCallCases = async () => {
  return prisma.callCase.findMany({
    where: demoFilter(),
    orderBy: { createdAt: "desc" }
  });
};

const listReferredCallCases = async () => {
  return prisma.callCase.findMany({
    where: {
      ...demoFilter(),
      referredToDoctor: true
    },
    orderBy: { createdAt: "desc" }
  });
};

const createCallCase = async (input: CreateCallCaseInput) => {
  const patient = await prisma.patient.create({
    data: {
      ...input.patient,
      isDemo: true
    }
  });

  const callCase = await prisma.callCase.create({
    data: {
      patientId: patient.id,
      agentId: input.callCase.agentId,
      villageId: input.patient.villageId,
      phcId: input.callCase.phcId,
      symptoms: input.callCase.symptoms,
      conditionCategory: input.callCase.conditionCategory,
      riskLevel: input.callCase.riskLevel,
      emergency: input.callCase.emergency,
      referredToDoctor: input.callCase.referredToDoctor,
      medicineNeedCategory: input.callCase.medicineNeedCategory,
      followUpNeeded: input.callCase.followUpNeeded,
      isDemo: true
    }
  });

  return { patient, callCase };
};

export const callsService = {
  listCallCases,
  listReferredCallCases,
  createCallCase
};
