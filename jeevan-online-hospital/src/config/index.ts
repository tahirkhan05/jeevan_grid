import dotenv from "dotenv";
import path from "path";

export function loadConfig() {
  const envPath = path.resolve(process.cwd(), ".env");
  dotenv.config({ path: envPath });
  dotenv.config({ path: path.resolve(process.cwd(), "src", ".env") });
}

loadConfig();

export interface AppConfig {
  DATABASE_URL: string;
  PORT: number;
  GEMINI_API_KEY: string;
  GEMINI_MODEL: string;
  GEMINI_ENABLE_FALLBACK: boolean;
}

export const config: AppConfig = {
  DATABASE_URL: process.env.DATABASE_URL || "",
  PORT: Number(process.env.PORT || 5000),
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  GEMINI_MODEL: process.env.GEMINI_MODEL || "gemini-2.5-flash",
  GEMINI_ENABLE_FALLBACK: String(process.env.GEMINI_ENABLE_FALLBACK).toLowerCase() === "true",
};
