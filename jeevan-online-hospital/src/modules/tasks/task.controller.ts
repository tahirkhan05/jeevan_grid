import { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../utils/http";
import { completeTask, createTask, listDailyFollowUps, listOverdueTasks } from "./task.service";
import { taskCreateSchema } from "./task.schema";

export async function createTaskHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await createTask(taskCreateSchema.parse(req.body));
    return sendSuccess(res, "Task created successfully", data, 201);
  } catch (error) {
    return next(error);
  }
}

export async function listDailyFollowUpsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listDailyFollowUps();
    return sendSuccess(res, "Daily follow-up tasks fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function listOverdueTasksHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await listOverdueTasks();
    return sendSuccess(res, "Overdue tasks fetched successfully", data);
  } catch (error) {
    return next(error);
  }
}

export async function completeTaskHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await completeTask(req.params.id);
    return sendSuccess(res, "Task marked as completed", data);
  } catch (error) {
    return next(error);
  }
}
