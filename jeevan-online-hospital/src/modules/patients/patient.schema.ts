import { z } from "zod";

export const conditionCategorySchema = z.enum([
  "PREGNANCY",
  "MATERNAL_EMERGENCY",
  "ANEMIA",
  "MENSTRUAL_PCOS",
  "HYPERTENSION_CVD",
  "DIABETES",
  "TOBACCO_COPD",
  "CHILD_PNEUMONIA",
  "NEWBORN_DANGER_SIGNS",
  "MALNUTRITION",
  "DENGUE_MALARIA_FEVER",
  "COMMON",
]);

export const patientCreateSchema = z.object({
  name: z.string().trim().min(1, "Patient name is required"),
  age: z.number().int().min(0, "Age must be zero or greater").max(130, "Age must be realistic"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]),
  village: z.string().trim().min(1, "Village is required"),
  phone: z.string().trim().min(5).optional(),
  conditionCategory: conditionCategorySchema,
  facilityId: z.string().trim().min(1, "facilityId is required"),
  createdById: z.string().trim().min(1, "createdById is required"),
});

export const patientUpdateSchema = patientCreateSchema.partial();

export type PatientCreateInput = z.infer<typeof patientCreateSchema>;
export type PatientUpdateInput = z.infer<typeof patientUpdateSchema>;
