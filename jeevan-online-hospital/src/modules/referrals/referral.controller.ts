import { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/http";
import {
  approveReferral,
  createReferralRequest,
  getReferralDetails,
  listPendingReferrals,
  rejectReferral,
  requestMoreReferralInfo,
} from "./referral.service";
import {
  referralCreateSchema,
  referralDoctorActionSchema,
  referralMoreInfoSchema,
  referralRejectSchema,
} from "./referral.schema";

export async function createReferralHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await createReferralRequest(referralCreateSchema.parse(req.body));
    return sendSuccess(res, "Referral request created successfully", data, 201);
  } catch (error) {
    return next(error);
  }
}

export async function listPendingReferralsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listPendingReferrals();
    return sendSuccess(res, "Pending referrals fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function getReferralDetailsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await getReferralDetails(req.params.id);
    return sendSuccess(res, "Referral details fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function approveReferralHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await approveReferral(req.params.id, referralDoctorActionSchema.parse(req.body));
    return sendSuccess(res, "Referral approved successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function rejectReferralHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await rejectReferral(req.params.id, referralRejectSchema.parse(req.body));
    return sendSuccess(res, "Referral rejected successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function requestMoreReferralInfoHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await requestMoreReferralInfo(req.params.id, referralMoreInfoSchema.parse(req.body));
    return sendSuccess(res, "More referral information requested successfully", data);
  } catch (error) {
    return next(error);
  }
}
