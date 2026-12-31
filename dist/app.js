/// <reference path="./types/express.d.ts" />
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import router from "./routes/index.js";
import { auth } from "./config/auth.js";
import { env, frontendOrigin } from "./config/env.js";
import databaseReady from "./middlewares/database-ready.js";
import errorHandler from "./middlewares/error.js";
import createRateLimiter from "./utils/rate-limit.js";
const app = express();
app.set("trust proxy", 1);
app.use(databaseReady);
app.use(helmet());
app.use(cors({
    origin: frontendOrigin,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
    maxAge: 86_400,
}));
app.use("/api/v1", createRateLimiter(env.RATE_LIMIT_WINDOW_MS, env.RATE_LIMIT_MAX, "Too many API requests"));
app.use("/api/auth", createRateLimiter(env.RATE_LIMIT_WINDOW_MS, env.RATE_LIMIT_MAX, "Too many authentication requests"));
app.all("/api/auth/verify-email", (_req, res) => {
    res.status(404).json({ message: "Not found" });
});
app.all("/api/auth/send-verification-email", (_req, res) => {
    res.status(404).json({ message: "Not found" });
});
app.all("/api/auth/send-verification-email", (_req, res) => {
    res.status(404).json({ message: "Not found" });
});
app.all("/api/auth/*splat", toNodeHandler(auth));
app.use(express.json({
    verify: (req, _res, buffer) => {
        req.rawBody = Buffer.from(buffer);
    },
}));
app.use("/api/v1", router);
app.get("/health", createRateLimiter(60_000, 60, "Too many health checks"), (_req, res) => {
    res.status(200).json({ status: "ok" });
});
app.get("/", (req, res) => {
    res.send("Hello World! for Blood Donation Application API");
});
app.use(errorHandler);
export default app;
