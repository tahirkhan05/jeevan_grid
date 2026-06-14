import { Router } from "express";
import { callsController } from "./calls.controller";

export const callsRouter = Router();

callsRouter.get("/", callsController.listCallCases);
callsRouter.post("/", callsController.createCallCase);
callsRouter.get("/referred", callsController.listReferredCallCases);
