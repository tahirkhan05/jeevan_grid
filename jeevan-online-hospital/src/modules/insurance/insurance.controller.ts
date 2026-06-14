import { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../utils/http";
import { insuranceSchemeCreateSchema, insuranceSchemeUpdateSchema } from "./insurance.schema";
import { createInsuranceScheme, updateInsuranceScheme } from "./insurance.service";

const disclaimer =
  "This record supports eligibility tracking only. It does not guarantee insurance or healthcare scheme approval.";

export async function createInsuranceSchemeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await createInsuranceScheme(insuranceSchemeCreateSchema.parse(req.body));
    return sendSuccess(res, `Insurance or scheme record created. ${disclaimer}`, data, 201);
  } catch (error) {
    return next(error);
  }
}

export async function updateInsuranceSchemeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await updateInsuranceScheme(req.params.id, insuranceSchemeUpdateSchema.parse(req.body));
    return sendSuccess(res, `Insurance or scheme record updated. ${disclaimer}`, data);
  } catch (error) {
    return next(error);
  }
}
