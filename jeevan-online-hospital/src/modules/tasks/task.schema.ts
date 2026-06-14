import { z } from "zod";

export const taskCreateSchema = z.object({
  patientId: z.string().trim().min(1, "patientId is required"),
  assignedToId: z.string().trim().min(1, "assignedToId is required"),
  title: z.string().trim().min(1, "Task title is required"),
  description: z.string().trim().optional(),
  dueDate: z.string().datetime().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  status: z.enum(["PENDING", "COMPLETED", "OVERDUE"]).optional(),
});

export type TaskCreateInput = z.infer<typeof taskCreateSchema>;
