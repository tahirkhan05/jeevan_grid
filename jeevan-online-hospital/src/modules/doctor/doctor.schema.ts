import { z } from "zod";

export const doctorCreateSchema = z.object({
  name: z.string().trim().min(1, "Doctor name is required"),
  email: z.string().trim().email("Valid doctor email is required"),
  phone: z.string().trim().optional(),
  facilityId: z.string().trim().min(1, "facilityId is required"),
});

export const doctorUpdateSchema = doctorCreateSchema.partial();

export type DoctorCreateInput = z.infer<typeof doctorCreateSchema>;
export type DoctorUpdateInput = z.infer<typeof doctorUpdateSchema>;
