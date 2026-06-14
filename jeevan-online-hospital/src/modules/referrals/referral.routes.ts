import { Router } from "express";
import {
  approveReferralHandler,
  createReferralHandler,
  getReferralDetailsHandler,
  listPendingReferralsHandler,
  rejectReferralHandler,
  requestMoreReferralInfoHandler,
} from "./referral.controller";

export const referralsRouter = Router();

referralsRouter.post("/", createReferralHandler);
referralsRouter.get("/pending", listPendingReferralsHandler);
referralsRouter.get("/:id", getReferralDetailsHandler);
referralsRouter.patch("/:id/approve", approveReferralHandler);
referralsRouter.patch("/:id/reject", rejectReferralHandler);
referralsRouter.patch("/:id/request-more-info", requestMoreReferralInfoHandler);
