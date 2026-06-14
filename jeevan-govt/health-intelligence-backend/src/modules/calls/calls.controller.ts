import type { Request, Response } from "express";
import { ZodError } from "zod";
import { callsService } from "./calls.service";
import { createCallCaseSchema } from "./calls.validation";

const listCallCases = async (_req: Request, res: Response) => {
  const callCases = await callsService.listCallCases();
  res.json({ data: callCases });
};

const listReferredCallCases = async (_req: Request, res: Response) => {
  const callCases = await callsService.listReferredCallCases();
  res.json({ data: callCases });
};

const createCallCase = async (req: Request, res: Response) => {
  try {
    const payload = createCallCaseSchema.parse(req.body);
    const result = await callsService.createCallCase(payload);

    res.status(201).json({
      message: "Mock patient and call case created",
      data: result
    });
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({
        message: "Invalid call case payload",
        errors: error.flatten().fieldErrors
      });
      return;
    }

    console.error(error);
    res.status(500).json({ message: "Failed to create mock call case" });
  }
};

export const callsController = {
  listCallCases,
  listReferredCallCases,
  createCallCase
};
