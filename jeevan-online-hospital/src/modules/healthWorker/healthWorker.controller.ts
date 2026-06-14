import { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/http";
import { healthWorkerCreateSchema, healthWorkerUpdateSchema } from "./healthWorker.schema";
import {
  createHealthWorker,
  deleteHealthWorker,
  getDailyDashboard,
  listHealthWorkerHighRiskPatients,
  listHealthWorkers,
  listOverdueScreenings,
  updateHealthWorker,
} from "./healthWorker.service";

export async function listHealthWorkersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listHealthWorkers();
    return sendSuccess(res, "Health workers fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function createHealthWorkerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await createHealthWorker(healthWorkerCreateSchema.parse(req.body));
    return sendSuccess(res, "Health worker created successfully", data, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updateHealthWorkerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await updateHealthWorker(req.params.id, healthWorkerUpdateSchema.parse(req.body));
    return sendSuccess(res, "Health worker updated successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function deleteHealthWorkerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await deleteHealthWorker(req.params.id);
    return sendSuccess(res, "Health worker deleted successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function getDailyDashboardHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getDailyDashboard();
    return sendSuccess(res, "Health worker daily dashboard fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function listHealthWorkerHighRiskPatientsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listHealthWorkerHighRiskPatients();
    return sendSuccess(res, "Health worker high-risk patients fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function listOverdueScreeningsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listOverdueScreenings();
    return sendSuccess(res, "Overdue screenings fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}
