import { rateLimit } from "express-rate-limit";
import AppError from "./app-error.js";
export default function createRateLimiter(windowMs, limit, message = "Too many requests") {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (_req, _res, next) => {
            next(new AppError(429, "TOO_MANY_REQUESTS", message));
        },
    });
}
