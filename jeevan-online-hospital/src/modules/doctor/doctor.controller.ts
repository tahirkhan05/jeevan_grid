import { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/http";
import { doctorCreateSchema, doctorUpdateSchema } from "./doctor.schema";
import {
  createDoctor,
  deleteDoctor,
  getDoctorPatientSummary,
  listDoctorHighRiskQueue,
  listDoctorPendingReviews,
  listDoctors,
  updateDoctor,
} from "./doctor.service";

export async function listDoctorsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listDoctors();
    return sendSuccess(res, "Doctors fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function createDoctorHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await createDoctor(doctorCreateSchema.parse(req.body));
    return sendSuccess(res, "Doctor created successfully", data, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updateDoctorHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await updateDoctor(req.params.id, doctorUpdateSchema.parse(req.body));
    return sendSuccess(res, "Doctor updated successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function deleteDoctorHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await deleteDoctor(req.params.id);
    return sendSuccess(res, "Doctor deleted successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function listDoctorHighRiskQueueHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listDoctorHighRiskQueue();
    return sendSuccess(res, "Doctor high-risk queue fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function listDoctorPendingReviewsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listDoctorPendingReviews();
    return sendSuccess(res, "Doctor pending reviews fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function getDoctorPatientSummaryHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getDoctorPatientSummary(req.params.patientId);
    return sendSuccess(res, "Doctor patient summary fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}
