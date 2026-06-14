import { Router } from "express";
import {
  createDoctorHandler,
  deleteDoctorHandler,
  getDoctorPatientSummaryHandler,
  listDoctorHighRiskQueueHandler,
  listDoctorPendingReviewsHandler,
  listDoctorsHandler,
  updateDoctorHandler,
} from "./doctor.controller";

export const doctorRouter = Router();

doctorRouter.get("/high-risk-queue", listDoctorHighRiskQueueHandler);
doctorRouter.get("/pending-reviews", listDoctorPendingReviewsHandler);
doctorRouter.get("/patient-summary/:patientId", getDoctorPatientSummaryHandler);
doctorRouter.get("/", listDoctorsHandler);
doctorRouter.post("/", createDoctorHandler);
doctorRouter.put("/:id", updateDoctorHandler);
doctorRouter.delete("/:id", deleteDoctorHandler);
