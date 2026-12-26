import { Router } from "express";

export const healthRouter = Router();

// Liveness: "process is up" — must stay cheap, no dependency checks
healthRouter.get("/", (_req, res) => {
    res.json({ status: "ok", uptime: Math.round(process.uptime()) });
});

// Readiness: "ready to take traffic" — check DB/cache here and 503 if down
export const readyRouter = Router();
readyRouter.get("/", async (_req, res) => {
    // TODO: await dbHealthcheck() etc.
    res.json({ status: "ready" });
});
