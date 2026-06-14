import { prisma } from "../../lib/prisma";
import { ApiError } from "../../utils/http";
import { VisitCreateInput } from "./visit.schema";

const visitSelect = {
  id: true,
  patientId: true,
  healthWorkerId: true,
  visitDate: true,
  symptoms: true,
  notes: true,
  vitals: {
    select: {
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
      updatedAt: true,
    },
  },
  createdAt: true,
  updatedAt: true,
};

export async function createVisit(input: VisitCreateInput) {
  return prisma.visit.create({
    data: {
      patientId: input.patientId,
      healthWorkerId: input.healthWorkerId,
      visitDate: input.visitDate ? new Date(input.visitDate) : new Date(),
      symptoms: input.symptoms,
      notes: input.notes,
      vitals: input.vitals ? { create: input.vitals } : undefined,
    },
    select: visitSelect,
  });
}

export async function getVisit(id: string) {
  const visit = await prisma.visit.findUnique({
    where: { id },
    select: visitSelect,
  });

  if (!visit) {
    throw new ApiError(404, "Visit not found");
  }

  return visit;
}
