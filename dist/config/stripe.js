import Stripe from "stripe";
import { env } from "./env.js";
import AppError from "../utils/app-error.js";
export function getStripeClient() {
    if (!env.STRIPE_SECRET_KEY) {
        throw new AppError(503, "INTERNAL_SERVER_ERROR", "Stripe is not configured");
    }
    return new Stripe(env.STRIPE_SECRET_KEY);
}
