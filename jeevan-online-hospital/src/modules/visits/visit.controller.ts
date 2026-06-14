import { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../utils/http";
import { visitCreateSchema } from "./visit.schema";
import { createVisit, getVisit } from "./visit.service";

export async function createVisitHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await createVisit(visitCreateSchema.parse(req.body));
    return sendSuccess(res, "Visit and vitals recorded successfully", data, 201);
  } catch (error) {
    return next(error);
  }
}

export async function getVisitHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getVisit(req.params.id);
    return sendSuccess(res, "Visit fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}
