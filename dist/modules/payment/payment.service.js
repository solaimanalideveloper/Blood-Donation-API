import { ObjectId } from "mongodb";
import { client, db } from "../../config/db.js";
import { env } from "../../config/env.js";
import { getStripeClient } from "../../config/stripe.js";
import AppError from "../../utils/app-error.js";
import { createPayment, findPaymentByFundingId, findPaymentBySessionId, paymentsCollection, webhookEventsCollection, } from "./payment.model.js";
export async function createCheckout(input, actor) {
    const fundingId = new ObjectId(input.fundingId);
    const funding = await db.collection("funding").findOne({ _id: fundingId });
    if (!funding)
        throw new AppError(404, "NOT_FOUND", "Funding record not found");
    if (actor.role !== "admin" && funding.payerId.toString() !== actor.id) {
        throw new AppError(403, "FORBIDDEN", "Only the funding payer can start checkout");
    }
    if (funding.status !== "pledged") {
        throw new AppError(409, "CONFLICT", "Only pledged funding can be paid");
    }
    if (input.amount !== funding.amount || input.currency.toUpperCase() !== funding.currency) {
        throw new AppError(400, "VALIDATION_ERROR", "Amount and currency must match the pledge");
    }
    if (await findPaymentByFundingId(fundingId)) {
        throw new AppError(409, "CONFLICT", "A checkout session already exists for this funding");
    }
    const stripe = getStripeClient();
    const checkout = await stripe.checkout.sessions.create({
        mode: "payment",
        line_items: [
            {
                quantity: 1,
                price_data: {
                    currency: funding.currency.toLowerCase(),
                    unit_amount: funding.amount,
                    product_data: { name: "Blood donation funding" },
                },
            },
        ],
        success_url: `${env.FRONTEND_URL}/payment-status?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.FRONTEND_URL}/payment-status?canceled=true`,
        client_reference_id: fundingId.toString(),
        metadata: { fundingId: fundingId.toString() },
    });
    if (!checkout.url) {
        throw new AppError(502, "INTERNAL_SERVER_ERROR", "Stripe did not return a checkout URL");
    }
    const now = new Date();
    const payment = {
        fundingId,
        stripeSessionId: checkout.id,
        stripePaymentIntentId: typeof checkout.payment_intent === "string" ? checkout.payment_intent : null,
        stripeChargeId: null,
        status: "pending",
        amount: funding.amount,
        currency: funding.currency,
        verifiedAt: null,
        lastWebhookEvent: null,
        createdAt: now,
        updatedAt: now,
    };
    await createPayment(payment);
    return { url: checkout.url, sessionId: checkout.id, fundingId: fundingId.toString() };
}
export async function getPayment(sessionId, actor) {
    const payment = await findPaymentBySessionId(sessionId);
    if (!payment)
        throw new AppError(404, "NOT_FOUND", "Payment session not found");
    const funding = await db.collection("funding").findOne({ _id: payment.fundingId });
    if (!funding)
        throw new AppError(404, "NOT_FOUND", "Funding record not found");
    if (actor.role !== "admin" && funding.payerId.toString() !== actor.id) {
        throw new AppError(403, "FORBIDDEN", "You cannot access this payment");
    }
    return {
        sessionId: payment.stripeSessionId,
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency,
        verifiedAt: payment.verifiedAt,
        fundingId: payment.fundingId.toString(),
    };
}
async function updatePaymentFromEvent(event) {
    const supportedEvents = [
        "checkout.session.completed",
        "checkout.session.async_payment_failed",
        "checkout.session.async_payment_succeeded",
        "charge.refunded",
    ];
    if (!supportedEvents.includes(event.type))
        return;
    const session = client.startSession();
    try {
        await session.withTransaction(async () => {
            const alreadyProcessed = await webhookEventsCollection.findOne({ eventId: event.id }, { session });
            if (alreadyProcessed)
                return;
            let payment = null;
            let status = null;
            let paymentIntentId = null;
            let chargeId = null;
            if (event.type === "checkout.session.completed" ||
                event.type === "checkout.session.async_payment_failed" ||
                event.type === "checkout.session.async_payment_succeeded") {
                const checkout = event.data.object;
                payment = await paymentsCollection.findOne({ stripeSessionId: checkout.id }, { session });
                status = event.type === "checkout.session.async_payment_failed"
                    ? "failed"
                    : checkout.payment_status === "paid" ||
                        event.type === "checkout.session.async_payment_succeeded"
                        ? "paid"
                        : null;
                paymentIntentId =
                    typeof checkout.payment_intent === "string" ? checkout.payment_intent : null;
            }
            else if (event.type === "charge.refunded") {
                const charge = event.data.object;
                payment = await paymentsCollection.findOne({ stripePaymentIntentId: String(charge.payment_intent ?? "") }, { session });
                status = charge.amount_refunded >= charge.amount ? "refunded" : "partially_refunded";
                paymentIntentId = String(charge.payment_intent ?? "");
                chargeId = charge.id;
            }
            if (!payment) {
                throw new AppError(404, "NOT_FOUND", "Payment for Stripe event was not found");
            }
            await webhookEventsCollection.insertOne({ eventId: event.id, eventType: event.type, createdAt: new Date() }, { session });
            if (!status)
                return;
            if (payment.status === "refunded" && status === "paid")
                return;
            const now = new Date();
            await paymentsCollection.updateOne({ _id: payment._id }, {
                $set: {
                    status,
                    webhookEventId: event.id,
                    lastWebhookEvent: event.type,
                    stripePaymentIntentId: paymentIntentId ?? payment.stripePaymentIntentId,
                    ...(chargeId ? { stripeChargeId: chargeId } : {}),
                    ...(status === "paid" ? { verifiedAt: now } : {}),
                    updatedAt: now,
                },
            }, { session });
            const fundingStatus = status === "paid" || status === "failed" || status === "refunded"
                ? status
                : null;
            if (fundingStatus) {
                await db.collection("funding").updateOne({ _id: payment.fundingId }, {
                    $set: {
                        status: fundingStatus,
                        ...(status === "paid" ? { relatedPaymentId: payment._id } : {}),
                        updatedAt: now,
                    },
                }, { session });
            }
        });
    }
    catch (error) {
        if (typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000) {
            const duplicate = await webhookEventsCollection.findOne({ eventId: event.id });
            if (duplicate)
                return;
        }
        throw error;
    }
    finally {
        await session.endSession();
    }
}
export async function handleStripeWebhook(rawBody, signature) {
    if (!env.STRIPE_WEBHOOK_SECRET) {
        throw new AppError(503, "INTERNAL_SERVER_ERROR", "Stripe webhook is not configured");
    }
    const stripe = getStripeClient();
    let event;
    try {
        event = stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    }
    catch {
        throw new AppError(400, "VALIDATION_ERROR", "Invalid Stripe webhook signature");
    }
    await updatePaymentFromEvent(event);
}
