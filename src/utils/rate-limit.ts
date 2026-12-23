import { rateLimit } from "express-rate-limit";
import AppError from "./app-error.ts";

export default function createRateLimiter(
  windowMs: number,
  limit: number,
  message = "Too many requests",
) {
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
