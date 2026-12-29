import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutSchema } from "./payment.validation.ts";
import {
  canTransitionPaymentStatus,
  fundingStatusForPayment,
  matchesStripeCheckoutPrice,
  toStripeUnitAmount,
} from "./payment.rules.ts";
import {
  fundingListQuerySchema,
  updateFundingStatusSchema,
} from "../funding/funding.validation.ts";

const fundingId = "507f1f77bcf86cd799439011";

test("checkout accepts a funding id and rejects client-supplied pricing", () => {
  assert.deepEqual(checkoutSchema.parse({ fundingId }), { fundingId });
  assert.equal(
    checkoutSchema.safeParse({ fundingId, amount: 1, currency: "USD" }).success,
    false,
  );
});

test("Stripe amounts are derived from whole-unit BDT and USD funding values", () => {
  assert.deepEqual(toStripeUnitAmount(125, "BDT"), {
    currency: "bdt",
    unitAmount: 12_500,
  });
  assert.deepEqual(toStripeUnitAmount(25, "usd"), {
    currency: "usd",
    unitAmount: 2_500,
  });
  const expected = toStripeUnitAmount(125, "BDT");
  assert.equal(matchesStripeCheckoutPrice(12_500, "bdt", expected), true);
  assert.equal(matchesStripeCheckoutPrice(125, "bdt", expected), false);
  assert.equal(matchesStripeCheckoutPrice(12_500, "usd", expected), false);
  assert.throws(() => toStripeUnitAmount(0, "BDT"));
  assert.throws(() => toStripeUnitAmount(1, "EUR"));
  assert.throws(() => toStripeUnitAmount(1_000_000, "USD"));
});

test("payment status transitions cannot downgrade a confirmed payment", () => {
  assert.equal(canTransitionPaymentStatus("pending", "paid"), true);
  assert.equal(canTransitionPaymentStatus("failed", "paid"), true);
  assert.equal(canTransitionPaymentStatus("paid", "failed"), false);
  assert.equal(canTransitionPaymentStatus("refunded", "paid"), false);
  assert.equal(canTransitionPaymentStatus("partially_refunded", "refunded"), true);
});

test("partial refunds propagate to funding status and can be filtered", () => {
  assert.equal(fundingStatusForPayment("partially_refunded"), "partially_refunded");
  assert.deepEqual(
    fundingListQuerySchema.parse({ status: "partially_refunded" }).status,
    "partially_refunded",
  );
  assert.deepEqual(
    updateFundingStatusSchema.parse({ status: "partially_refunded" }),
    { status: "partially_refunded" },
  );
});
