import { z } from "zod";

export const referralCreateSchema = z.object({
  patientId: z.string().trim().min(1, "patientId is required"),
  visitId: z.string().trim().min(1, "visitId is required").optional(),
  riskAssessmentId: z.string().trim().min(1, "riskAssessmentId is required").optional(),
  aiSummaryId: z.string().trim().min(1, "aiSummaryId is required").optional(),
  requestedById: z.string().trim().min(1, "requestedById is required"),
  reason: z.string().trim().min(1, "Referral reason is required"),
  healthWorkerNotes: z.string().trim().optional(),
});

export const referralDoctorActionSchema = z.object({
  reviewedById: z.string().trim().min(1, "reviewedById is required"),
  doctorNotes: z.string().trim().optional(),
  followUpDate: z.string().datetime().optional(),
});

export const referralRejectSchema = referralDoctorActionSchema.extend({
  rejectionReason: z.string().trim().min(1, "rejectionReason is required"),
});

export const referralMoreInfoSchema = referralDoctorActionSchema.extend({
  doctorNotes: z.string().trim().min(1, "doctorNotes are required when requesting more information"),
});

export type ReferralCreateInput = z.infer<typeof referralCreateSchema>;
export type ReferralDoctorActionInput = z.infer<typeof referralDoctorActionSchema>;
export type ReferralRejectInput = z.infer<typeof referralRejectSchema>;
export type ReferralMoreInfoInput = z.infer<typeof referralMoreInfoSchema>;
