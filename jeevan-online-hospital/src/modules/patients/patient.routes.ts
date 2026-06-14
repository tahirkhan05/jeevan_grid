import { Router } from "express";
import {
  createPatientHandler,
  getPatientHandler,
  listPatientInsuranceSchemesHandler,
  listPatientsHandler,
  listPatientVisitsHandler,
  updatePatientHandler,
} from "./patient.controller";

export const patientsRouter = Router();

patientsRouter.post("/", createPatientHandler);
patientsRouter.get("/", listPatientsHandler);
patientsRouter.get("/:id", getPatientHandler);
patientsRouter.patch("/:id", updatePatientHandler);
patientsRouter.get("/:id/visits", listPatientVisitsHandler);
patientsRouter.get("/:id/insurance-schemes", listPatientInsuranceSchemesHandler);
