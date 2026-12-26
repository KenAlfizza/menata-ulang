import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";

export const helloRouter = Router();

// Never trust input: strict schema + character allowlist (blocks HTML/emoji injection)
const nameSchema = z.object({
    name: z
        .string()
        .min(1)
        .max(100)
        .regex(/^[\p{L}\p{N}\p{M} _-]+$/u, "name contains invalid characters"),
});

// Public POST — validated; bad input → 400 via central handler
helloRouter.post("/", (req, res, next) => {
    const result = nameSchema.safeParse(req.body ?? {});
    if (!result.success) return next(result.error);
    res.status(201).json({ message: `Hello, ${result.data.name}!` });
});

// Protected GET — requires a valid Bearer JWT
helloRouter.get("/me", requireAuth, (req, res) => {
    res.json({ user: req.user });
});
