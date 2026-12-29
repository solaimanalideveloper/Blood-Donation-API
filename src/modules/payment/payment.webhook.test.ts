import assert from "node:assert/strict";
import { test } from "node:test";
import Stripe from "stripe";
import AppError from "../../utils/app-error.ts";
import { verifyStripeWebhookSignature } from "./payment.webhook.ts";

test("Stripe webhook signature is verified against the raw payload", () => {
  const stripe = new Stripe("sk_test_unit_test");
  const secret = "whsec_unit_test";
  const payload = JSON.stringify({
    id: "evt_unit_test",
    object: "event",
    api_version: "2025-03-31.basil",
    created: 1,
    data: { object: {} },
    livemode: false,
    pending_webhooks: 1,
    request: null,
    type: "checkout.session.completed",
  });
  const rawBody = Buffer.from(payload);
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret });

  assert.equal(
    verifyStripeWebhookSignature(stripe, rawBody, signature, secret).id,
    "evt_unit_test",
  );
  assert.throws(
    () => verifyStripeWebhookSignature(stripe, rawBody, "invalid", secret),
    (error: unknown) => error instanceof AppError && error.statusCode === 400,
  );
});
