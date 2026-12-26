import express from "express";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { env, corsOrigins } from "./config/index.js";
import { logger } from "./logger.js";
import { healthRouter, readyRouter } from "./routes/health.js";
import { helloRouter } from "./routes/hello.js";
import { notFound, errorHandler } from "./middleware/errors.js";

export function createApp() {
    const app = express();

    // 1. Security headers: HSTS, X-Content-Type-Options, X-Frame-Options, ...
    //    For a pure JSON API you can disable CSP: helmet({ contentSecurityPolicy: false })
    app.use(helmet());
    app.disable("x-powered-by");

    // 2. CORS: allowlist only. Empty list = no CORS headers (same-origin only).
    app.use(
        cors({
            origin: corsOrigins.length ? corsOrigins : false,
            credentials: true,
            maxAge: 86_400,
        })
    );

    // 3. Rate limiting per IP. In multi-instance deployments use a shared
    //    store (Redis/Memcached) so limits aren't per-process.
    app.use(
        rateLimit({
            windowMs: env.RATE_LIMIT_WINDOW_SEC * 1000,
            limit: env.RATE_LIMIT_MAX,
            standardHeaders: true,
            legacyHeaders: false,
            handler: (req, res) => {
                logger.warn({ ip: req.ip }, "rate limit exceeded");
                res.status(429).json({ error: "Too many requests, try again later." });
            },
        })
    );

    // 4. Body parsing: JSON only, small cap (defense against payload bombs)
    app.use(express.json({ limit: "10kb" }));

    // 5. Request logging (status, latency) via pino
    app.use((req, res, next) => {
        const start = Date.now();
        res.on("finish", () => {
            logger.info(
                { method: req.method, path: req.path, status: res.statusCode, durationMs: Date.now() - start },
                "request"
            );
        });
        next();
    });

    // 6. Routes
    app.use("/health", healthRouter);
    app.use("/ready", readyRouter);
    app.use("/hello", helloRouter);

    // 7. 404 + central error handler (always last)
    app.use(notFound);
    app.use(errorHandler);

    return app;
}
