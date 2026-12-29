import { env } from "./env.js";
const secret = env.JWT_SECRET ?? env.BETTER_AUTH_SECRET;
if (!secret) {
    throw new Error("Set JWT_SECRET or BETTER_AUTH_SECRET to sign access tokens");
}
export const accessTokenSecret = new TextEncoder().encode(secret);
