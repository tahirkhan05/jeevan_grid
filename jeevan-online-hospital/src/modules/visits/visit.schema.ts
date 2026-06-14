import { z } from "zod";

const vitalCreateSchema = z.object({
  temperature: z.number().min(25).max(45).optional(),
  systolicBp: z.number().int().min(40).max(260).optional(),
  diastolicBp: z.number().int().min(20).max(180).optional(),
  pulse: z.number().int().min(20).max(250).optional(),
  spo2: z.number().int().min(0).max(100).optional(),
  respiratoryRate: z.number().int().min(0).max(80).optional(),
  weight: z.number().min(0).max(400).optional(),
  muac: z.number().min(0).max(80).optional(),
  glucose: z.number().min(0).max(1000).optional(),
});

export const visitCreateSchema = z.object({
  patientId: z.string().trim().min(1, "patientId is required"),
  healthWorkerId: z.string().trim().min(1, "healthWorkerId is required"),
  visitDate: z.string().datetime().optional(),
  symptoms: z.array(z.string().trim().min(1)).min(1, "At least one symptom is required"),
  notes: z.string().trim().optional(),
  vitals: vitalCreateSchema.optional(),
});

export type VisitCreateInput = z.infer<typeof visitCreateSchema>;
