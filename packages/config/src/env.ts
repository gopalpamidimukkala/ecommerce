import { z } from "zod";
import * as fs from "node:fs";
import * as path from "node:path";
import * as dotenv from "dotenv";

function loadEnvUpwards() {
  let dir = process.cwd();
  for (let i = 0; i < 10; i++) {
    const candidate = path.join(dir, ".env");
    if (fs.existsSync(candidate)) {
      dotenv.config({ path: candidate });
      return;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  // fallback: load from CWD if present
  dotenv.config();
}
loadEnvUpwards();

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url(),
  SHADOW_DATABASE_URL: z.string().url().optional(),

  // Clerk (server)
  CLERK_SECRET_KEY: z.string().min(10),
  CLERK_PUBLISHABLE_KEY: z.string().optional(),

  // R2 (optional for now)
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  R2_PUBLIC_BASE_URL: z.string().url().optional(),

  // Payments (later)
  PAYMENT_PROVIDER: z.enum(["Razorpay", "Dummy"]).default("Dummy"),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),

  PORT: z.coerce.number().default(8787),
});

export const env = EnvSchema.parse(process.env);
export type Env = z.infer<typeof EnvSchema>;
