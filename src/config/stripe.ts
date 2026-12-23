import Stripe from "stripe";
import { env } from "./env.ts";
import AppError from "../utils/app-error.ts";

export function getStripeClient(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new AppError(503, "INTERNAL_SERVER_ERROR", "Stripe is not configured");
  }
  return new Stripe(env.STRIPE_SECRET_KEY);
}