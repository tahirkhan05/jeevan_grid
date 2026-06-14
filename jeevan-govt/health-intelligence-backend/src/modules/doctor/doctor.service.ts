import type { Prisma } from "@prisma/client";
import { env } from "../../config/env";
import { prisma } from "../../lib/prisma";

const demoFilter = () => (env.DEMO_MODE ? { isDemo: true } : {});

const listReferredCases = async () => {
  return prisma.callCase.findMany({
    where: {
      ...demoFilter(),
      referredToDoctor: true
    },
    orderBy: { createdAt: "desc" }
  });
};

const updateCaseNotes = async (
  id: string,
  input: Pick<Prisma.CallCaseUpdateInput, "doctorNotes" | "riskLevel" | "followUpNeeded">
) => {
  return prisma.callCase.update({
    where: { id },
    data: {
      doctorNotes: input.doctorNotes,
      riskLevel: input.riskLevel,
      followUpNeeded: input.followUpNeeded
    }
  });
};

export const doctorService = {
  listReferredCases,
  updateCaseNotes
};
