import Stripe from "stripe";
import { env } from "./env.ts";
import AppError from "../utils/app-error.ts";

export function getStripeClient(): Stripe {
  if (!env.STRIPE_SECRET_KEY?.startsWith("sk_test_")) {
    throw new AppError(503, "INTERNAL_SERVER_ERROR", "Stripe test mode is not configured");
  }
  return new Stripe(env.STRIPE_SECRET_KEY);
}