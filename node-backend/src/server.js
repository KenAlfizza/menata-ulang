import { createApp } from "./app.js";
import { env } from "./config/index.js";
import { logger } from "./logger.js";

const app = createApp();
const server = app.listen(env.PORT, env.HOST, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "server started");
});

function shutdown(signal) {
    logger.info({ signal }, "shutting down");
    server.close(() => {
        // Also close DB pools, Redis clients, etc. here
        logger.info("server closed");
        process.exit(0);
    });
    // Force-kill if something refuses to drain (10s grace)
    setTimeout(() => {
        logger.error("forced exit after shutdown timeout");
        process.exit(1);
    }, 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Don't limp along after a crash — exit and let the container restart
process.on("uncaughtException", (err) => {
    logger.fatal({ err }, "uncaught exception");
    process.exit(1);
});
