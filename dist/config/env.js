import "dotenv/config";
import { z } from "zod";
const environmentSchema = z.object({
    PORT: z.coerce.number().int().positive().default(5000),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    API_URL: z.string().url().default("http://localhost:5000"),
    FRONTEND_URL: z.string().url().default("http://localhost:3000"),
    CORS_ORIGIN: z.string().url().default("http://localhost:3000"),
    MONGODB_URI: z.string().optional(),
    MONGODB_DATABASE_NAME: z.string().min(1).default("Blood-Donation-API"),
    MONGODB_USER_NAME: z.string().optional(),
    MONGODB_PASSWORD: z.string().optional(),
    BETTER_AUTH_SECRET: z.string().min(32).optional(),
    BETTER_AUTH_URL: z.string().url().optional(),
    JWT_SECRET: z.string().min(32).optional(),
    STRIPE_SECRET_KEY: z.string().optional(),
    STRIPE_WEBHOOK_SECRET: z.string().optional(),
    IMAGEBB_API_KEY: z.string().optional(),
    SEED_ADMIN_EMAIL: z.string().email().optional(),
    SEED_ADMIN_PASSWORD: z.string().min(8).optional(),
    SEED_ADMIN_NAME: z.string().min(1).default("Development Admin"),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
});
export const env = environmentSchema.parse(process.env);
export const frontendOrigin = new URL(env.CORS_ORIGIN).origin;
export function getMongoUri() {
    if (env.MONGODB_URI)
        return env.MONGODB_URI;
    if (env.MONGODB_USER_NAME && env.MONGODB_PASSWORD) {
        return `mongodb+srv://${encodeURIComponent(env.MONGODB_USER_NAME)}:${encodeURIComponent(env.MONGODB_PASSWORD)}@cluster0.mtgx6h3.mongodb.net/`;
    }
    throw new Error("Set MONGODB_URI or both MONGODB_USER_NAME and MONGODB_PASSWORD");
}
