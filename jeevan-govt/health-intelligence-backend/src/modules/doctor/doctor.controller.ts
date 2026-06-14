import { RiskLevel } from "@prisma/client";
import type { Request, Response } from "express";
import { z, ZodError } from "zod";
import { doctorService } from "./doctor.service";

const updateCaseNotesSchema = z.object({
  doctorNotes: z.string().min(1),
  riskLevel: z.nativeEnum(RiskLevel).optional(),
  followUpNeeded: z.boolean().optional()
});

const listReferredCases = async (_req: Request, res: Response) => {
  const cases = await doctorService.listReferredCases();
  res.json({ data: cases });
};

const updateCaseNotes = async (req: Request, res: Response) => {
  try {
    const payload = updateCaseNotesSchema.parse(req.body);
    const callCase = await doctorService.updateCaseNotes(req.params.id, payload);

    res.json({
      message: "Doctor notes updated",
      data: callCase
    });
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({
        message: "Invalid doctor notes payload",
        errors: error.flatten().fieldErrors
      });
      return;
    }

    console.error(error);
    res.status(500).json({ message: "Failed to update doctor notes" });
  }
};

export const doctorController = {
  listReferredCases,
  updateCaseNotes
};
