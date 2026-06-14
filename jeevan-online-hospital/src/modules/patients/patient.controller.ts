import { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../utils/http";
import { patientCreateSchema, patientUpdateSchema } from "./patient.schema";
import {
  createPatient,
  getPatientProfile,
  listPatientInsuranceSchemes,
  listPatients,
  listPatientVisits,
  updatePatient,
} from "./patient.service";

export async function createPatientHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await createPatient(patientCreateSchema.parse(req.body));
    return sendSuccess(res, "Patient registered successfully", data, 201);
  } catch (error) {
    return next(error);
  }
}

export async function listPatientsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listPatients();
    return sendSuccess(res, "Patients fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function getPatientHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getPatientProfile(req.params.id);
    return sendSuccess(res, "Patient profile fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function updatePatientHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await updatePatient(req.params.id, patientUpdateSchema.parse(req.body));
    return sendSuccess(res, "Patient profile updated successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function listPatientVisitsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listPatientVisits(req.params.id);
    return sendSuccess(res, "Patient visits fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function listPatientInsuranceSchemesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listPatientInsuranceSchemes(req.params.id);
    return sendSuccess(res, "Patient insurance and scheme records fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}
