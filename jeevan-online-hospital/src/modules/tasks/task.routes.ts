import { Router } from "express";
import {
  completeTaskHandler,
  createTaskHandler,
  listDailyFollowUpsHandler,
  listOverdueTasksHandler,
} from "./task.controller";

export const tasksRouter = Router();

tasksRouter.post("/", createTaskHandler);
tasksRouter.get("/daily-followups", listDailyFollowUpsHandler);
tasksRouter.get("/overdue", listOverdueTasksHandler);
tasksRouter.patch("/:id/complete", completeTaskHandler);
