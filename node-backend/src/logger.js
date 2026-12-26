import pino from "pino";
import pinoPretty from "pino-pretty";
import { env, isProduction } from "./config/index.js";

// JSON logs in production (feeds log pipelines), pretty output locally.
const base = {
    level: env.LOG_LEVEL,
    redact: {
        paths: [
            "req.headers.authorization",
            "req.headers.cookie",
            "password",
            "token",
            "accessToken",
        ],
        censor: "[REDACTED]",
    },
};

export const logger = isProduction ? pino(base) : pino(base, pinoPretty());
