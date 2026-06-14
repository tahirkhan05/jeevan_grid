import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: err.issues.map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`),
    });
  }

  const status = err.status || 500;
  const message = err.message || "Internal Server Error";
  const errors = Array.isArray(err.errors) ? err.errors : [];

  console.error(err);
  res.status(status).json({ success: false, message, errors });
}
