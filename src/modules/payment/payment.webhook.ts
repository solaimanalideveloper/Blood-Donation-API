import type Stripe from "stripe";
import AppError from "../../utils/app-error.ts";

export function verifyStripeWebhookSignature(
  stripe: Stripe,
  rawBody: Buffer,
  signature: string,
  secret: string,
) {
  try {
    return stripe.webhooks.constructEvent(rawBody, signature, secret);
  } catch {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid Stripe webhook signature");
  }
}
