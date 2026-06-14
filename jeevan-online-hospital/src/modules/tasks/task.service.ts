import { prisma } from "../../lib/prisma";
import { ApiError } from "../../utils/http";
import { TaskCreateInput } from "./task.schema";

const taskSelect = {
  id: true,
  patientId: true,
  assignedToId: true,
  title: true,
  description: true,
  dueDate: true,
  priority: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  patient: {
    select: {
      id: true,
      name: true,
      age: true,
      gender: true,
      village: true,
      conditionCategory: true,
    },
  },
};

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfToday() {
  const date = new Date();
  date.setHours(23, 59, 59, 999);
  return date;
}

export async function createTask(input: TaskCreateInput) {
  return prisma.task.create({
    data: {
      ...input,
      dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
    },
    select: taskSelect,
  });
}

export async function listDailyFollowUps() {
  return prisma.task.findMany({
    where: {
      status: { not: "COMPLETED" },
      dueDate: {
        gte: startOfToday(),
        lte: endOfToday(),
      },
    },
    orderBy: [{ priority: "desc" }, { dueDate: "asc" }],
    select: taskSelect,
  });
}

export async function listOverdueTasks() {
  return prisma.task.findMany({
    where: {
      status: { not: "COMPLETED" },
      dueDate: {
        lt: startOfToday(),
      },
    },
    orderBy: { dueDate: "asc" },
    select: taskSelect,
  });
}

export async function completeTask(id: string) {
  const task = await prisma.task.findUnique({ where: { id }, select: { id: true } });

  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  return prisma.task.update({
    where: { id },
    data: { status: "COMPLETED" },
    select: taskSelect,
  });
}
