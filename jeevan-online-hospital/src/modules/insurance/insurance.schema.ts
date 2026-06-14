import { z } from "zod";

export const insuranceSchemeCreateSchema = z.object({
  patientId: z.string().trim().min(1, "patientId is required"),
  schemeName: z.string().trim().optional(),
  insuranceProvider: z.string().trim().optional(),
  policyOrCardNumber: z.string().trim().optional(),
  eligibilityStatus: z.enum(["INSURED", "SCHEME_ELIGIBLE", "UNINSURED", "UNKNOWN"]),
  validityDate: z.string().datetime().optional(),
  verificationStatus: z.enum(["VERIFIED", "PENDING", "NOT_VERIFIED"]).default("PENDING"),
  notes: z.string().trim().optional(),
});

export const insuranceSchemeUpdateSchema = insuranceSchemeCreateSchema.omit({ patientId: true }).partial();

export type InsuranceSchemeCreateInput = z.infer<typeof insuranceSchemeCreateSchema>;
export type InsuranceSchemeUpdateInput = z.infer<typeof insuranceSchemeUpdateSchema>;
