import { Router } from "express";
import { createVisitHandler, getVisitHandler } from "./visit.controller";

export const visitsRouter = Router();

visitsRouter.post("/", createVisitHandler);
visitsRouter.get("/:id", getVisitHandler);
