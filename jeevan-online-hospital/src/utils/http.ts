import { Response } from "express";

export function sendSuccess<T>(res: Response, message: string, data: T, statusCode = 200) {
  return res.status(statusCode).json({ success: true, message, data });
}

export class ApiError extends Error {
  status: number;
  errors: string[];

  constructor(status: number, message: string, errors: string[] = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}
