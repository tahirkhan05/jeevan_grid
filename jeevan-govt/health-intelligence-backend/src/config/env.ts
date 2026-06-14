import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const envSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  PORT: z.coerce.number().int().positive().default(5000),
  DEMO_MODE: z.coerce.boolean().default(true),
  USE_MOCK_GOVERNMENT_DATA: z.coerce.boolean().default(true),
  GEMINI_API_KEY: z.string().optional()
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment variables", parsedEnv.error.flatten().fieldErrors);
  throw new Error("Invalid environment variables");
}

export const env = parsedEnv.data;

console.log(`Gemini API key loaded: ${env.GEMINI_API_KEY ? "yes" : "no"}`);
