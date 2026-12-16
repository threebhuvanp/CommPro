import dotenv from "dotenv";
import path from "path";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const envSchema = z.object({
  PORT: z.preprocess(
    (value) => (value === undefined || value === "" ? "3000" : value),
    z.coerce.number().int().min(1).max(65535),
  ),
  PGHOST: z.string().min(1),
  PGPORT: z.coerce.number().int().min(1).max(65535),
  PGDATABASE: z.string().min(1),
  PGUSER: z.string().min(1),
  PGPASSWORD: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.preprocess(
    (value) => (value === undefined || value === "" ? "7d" : value),
    z.string().min(1),
  ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => ({
    path: issue.path.map((part) => String(part)).join("."),
    message: issue.message,
  }));
  console.error("Invalid environment configuration", details);
  throw new Error("Invalid environment configuration");
}

export const env = parsed.data;
