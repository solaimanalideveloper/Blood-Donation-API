import AppError from "../../utils/app-error.js";
export function verifyStripeWebhookSignature(stripe, rawBody, signature, secret) {
    try {
        return stripe.webhooks.constructEvent(rawBody, signature, secret);
    }
    catch {
        throw new AppError(400, "VALIDATION_ERROR", "Invalid Stripe webhook signature");
    }
}
