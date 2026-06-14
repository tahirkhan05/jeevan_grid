import { Router } from "express";
import { createInsuranceSchemeHandler, updateInsuranceSchemeHandler } from "./insurance.controller";

export const insuranceRouter = Router();

insuranceRouter.post("/", createInsuranceSchemeHandler);
insuranceRouter.patch("/:id", updateInsuranceSchemeHandler);
