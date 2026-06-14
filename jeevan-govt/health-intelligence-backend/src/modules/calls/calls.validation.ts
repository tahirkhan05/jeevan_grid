import { ConditionCategory, Gender, RiskLevel } from "@prisma/client";
import { z } from "zod";

export const createCallCaseSchema = z.object({
  patient: z.object({
    name: z.string().min(1),
    phone: z.string().min(1),
    aadhaarLast4: z.string().length(4),
    age: z.number().int().min(0).max(125),
    gender: z.nativeEnum(Gender),
    villageId: z.string().min(1),
    addressText: z.string().min(1),
    consentGiven: z.boolean()
  }),
  callCase: z.object({
    agentId: z.string().min(1).optional(),
    phcId: z.string().min(1),
    symptoms: z.array(z.string().min(1)).min(1),
    conditionCategory: z.nativeEnum(ConditionCategory),
    riskLevel: z.nativeEnum(RiskLevel),
    emergency: z.boolean(),
    referredToDoctor: z.boolean(),
    medicineNeedCategory: z.string().min(1).optional(),
    followUpNeeded: z.boolean()
  })
});

export type CreateCallCaseInput = z.infer<typeof createCallCaseSchema>;
