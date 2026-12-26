import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/index.js";

const key = () => new TextEncoder().encode(env.JWT_SECRET);

/** Sign a short-lived access token. Keep `payload` minimal — no secrets in it. */
export async function signAccessToken(payload, expiresInSec = 3600) {
    if (!env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
    const now = Math.floor(Date.now() / 1000);
    return new SignJWT(payload)
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt(now)
        .setExpirationTime(now + expiresInSec)
        .sign(key());
}

/** Require `Authorization: Bearer <token>` with a valid JWT. */
export async function requireAuth(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Authentication required" });
    }
    if (!env.JWT_SECRET) return res.status(503).json({ error: "Authentication unavailable" });
    try {
        const { payload } = await jwtVerify(header.slice(7), key(), { algorithms: ["HS256"] });
        req.user = payload;
        return next();
    } catch {
        return res.status(401).json({ error: "Invalid or expired token" });
    }
}
