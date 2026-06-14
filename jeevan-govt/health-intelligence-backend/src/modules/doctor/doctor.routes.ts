import { Router } from "express";
import { doctorController } from "./doctor.controller";

export const doctorRouter = Router();

doctorRouter.get("/referred-cases", doctorController.listReferredCases);
doctorRouter.patch("/cases/:id/notes", doctorController.updateCaseNotes);
