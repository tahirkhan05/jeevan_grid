import { prisma } from "../../lib/prisma";
import { ApiError } from "../../utils/http";
import { InsuranceSchemeCreateInput, InsuranceSchemeUpdateInput } from "./insurance.schema";

const insuranceSchemeSelect = {
  id: true,
  patientId: true,
  schemeName: true,
  insuranceProvider: true,
  policyOrCardNumber: true,
  eligibilityStatus: true,
  validityDate: true,
  verificationStatus: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
};

export async function createInsuranceScheme(input: InsuranceSchemeCreateInput) {
  return prisma.insuranceScheme.create({
    data: {
      ...input,
      validityDate: input.validityDate ? new Date(input.validityDate) : undefined,
    },
    select: insuranceSchemeSelect,
  });
}

export async function updateInsuranceScheme(id: string, input: InsuranceSchemeUpdateInput) {
  const existing = await prisma.insuranceScheme.findUnique({ where: { id }, select: { id: true } });

  if (!existing) {
    throw new ApiError(404, "Insurance or scheme record not found");
  }

  return prisma.insuranceScheme.update({
    where: { id },
    data: {
      ...input,
      validityDate: input.validityDate ? new Date(input.validityDate) : undefined,
    },
    select: insuranceSchemeSelect,
  });
}
