import "dotenv/config";
import { z } from "zod";

// Fail fast on misconfiguration instead of failing weirdly at runtime
const envSchema = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    HOST: z.string().default("0.0.0.0"),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
    // Comma-separated origin allowlist; empty = no cross-origin requests
    CORS_ORIGINS: z.string().default(""),
    RATE_LIMIT_WINDOW_SEC: z.coerce.number().int().min(1).default(60),
    RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(100),
    JWT_SECRET: z.string().min(32).optional(),
});

let parsed;
try {
    parsed = envSchema.parse(process.env);
} catch (err) {
    console.error("Invalid environment configuration:");
    console.error(err.issues);
    process.exit(1);
}

export const env = parsed;
export const isProduction = env.NODE_ENV === "production";
export const corsOrigins = env.CORS_ORIGINS
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
