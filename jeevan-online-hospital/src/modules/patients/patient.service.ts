import { prisma } from "../../lib/prisma";
import { ApiError } from "../../utils/http";
import { PatientCreateInput, PatientUpdateInput } from "./patient.schema";

const patientListSelect = {
  id: true,
  name: true,
  age: true,
  gender: true,
  village: true,
  conditionCategory: true,
  facilityId: true,
  createdAt: true,
  updatedAt: true,
};

const patientProfileSelect = {
  ...patientListSelect,
  phone: true,
  createdById: true,
};

export async function createPatient(input: PatientCreateInput) {
  return prisma.patient.create({
    data: input,
    select: patientProfileSelect,
  });
}

export async function listPatients() {
  return prisma.patient.findMany({
    orderBy: { createdAt: "desc" },
    select: patientListSelect,
  });
}

export async function getPatientProfile(id: string) {
  const patient = await prisma.patient.findUnique({
    where: { id },
    select: patientProfileSelect,
  });

  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  return patient;
}

export async function updatePatient(id: string, input: PatientUpdateInput) {
  await getPatientProfile(id);

  return prisma.patient.update({
    where: { id },
    data: input,
    select: patientProfileSelect,
  });
}

export async function listPatientVisits(patientId: string) {
  await getPatientProfile(patientId);

  return prisma.visit.findMany({
    where: { patientId },
    orderBy: { visitDate: "desc" },
    select: {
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
        },
      },
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function listPatientInsuranceSchemes(patientId: string) {
  await getPatientProfile(patientId);

  return prisma.insuranceScheme.findMany({
    where: { patientId },
    orderBy: { createdAt: "desc" },
    select: {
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
    },
  });
}
