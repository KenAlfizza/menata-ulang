import { ZodError } from "zod";
import { isProduction } from "../config/index.js";
import { logger } from "../logger.js";

export const notFound = (_req, res) => {
    res.status(404).json({ error: "Not found" });
};

/** Create a safe, intentional error with a client-facing message. */
export function httpError(status, message) {
    const err = new Error(message);
    err.exposeStatus = status;
    err.expose = true; // only errors marked like this are ever shown to clients
    return err;
}

/** Central handler: full details to logs, sanitized output to the client. */
export function errorHandler(err, req, res, _next) {
    let status = 500;
    let message = "Internal server error";
    let details;

    if (err instanceof ZodError) {
        status = 400;
        message = "Invalid request";
        details = err.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
    } else if (Number.isInteger(err.exposeStatus)) {
        status = err.exposeStatus;
        message = err.expose ? err.message : "Internal server error";
    }

    logger.error({ err }, "request failed");

    res.status(status).json({
        error: message,
        ...(details ? { details } : {}),
        ...(isProduction ? {} : { stack: err.stack }), // stack traces dev-only
    });
}
