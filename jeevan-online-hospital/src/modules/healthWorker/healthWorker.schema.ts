import { z } from "zod";

export const healthWorkerCreateSchema = z.object({
  name: z.string().trim().min(1, "Health worker name is required"),
  email: z.string().trim().email("Valid health worker email is required"),
  phone: z.string().trim().optional(),
  facilityId: z.string().trim().min(1, "facilityId is required"),
});

export const healthWorkerUpdateSchema = healthWorkerCreateSchema.partial();

export type HealthWorkerCreateInput = z.infer<typeof healthWorkerCreateSchema>;
export type HealthWorkerUpdateInput = z.infer<typeof healthWorkerUpdateSchema>;
