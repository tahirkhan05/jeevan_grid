import express from "express";
import cors from "cors";
import { json, urlencoded } from "express";
import { healthRouter } from "./modules/health";
import { patientsRouter } from "./modules/patients";
import { visitsRouter } from "./modules/visits";
import { riskRouter } from "./modules/risk";
import { riskAssessmentsRouter } from "./modules/risk/risk.routes";
import { tasksRouter } from "./modules/tasks";
import { referralsRouter } from "./modules/referrals";
import { insuranceRouter } from "./modules/insurance";
import { doctorRouter } from "./modules/doctor";
import { healthWorkerRouter } from "./modules/healthWorker";
import { aiRouter } from "./modules/ai";
import { aiSummaryRouter } from "./modules/ai/aiSummary.routes";
import { notFoundHandler } from "./middlewares/notFound";
import { errorHandler } from "./middlewares/errorHandler";

const app = express();

app.use(cors());
app.use(json());
app.use(urlencoded({ extended: true }));

app.use("/api/health", healthRouter);
app.use("/api/patients", patientsRouter);
app.use("/api/visits", visitsRouter);
app.use("/api/risk", riskRouter);
app.use("/api/risk-assessments", riskAssessmentsRouter);
app.use("/api/tasks", tasksRouter);
app.use("/api/referrals", referralsRouter);
app.use("/api/insurance-schemes", insuranceRouter);
app.use("/api/doctor", doctorRouter);
app.use("/api/doctors", doctorRouter);
app.use("/api/health-worker", healthWorkerRouter);
app.use("/api/health-workers", healthWorkerRouter);
app.use("/api/ai", aiRouter);
app.use("/api", aiSummaryRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
