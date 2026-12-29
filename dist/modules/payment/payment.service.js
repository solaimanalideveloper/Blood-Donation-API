import { ObjectId } from "mongodb";
import { client, db } from "../../config/db.js";
import { env } from "../../config/env.js";
import { getStripeClient } from "../../config/stripe.js";
import AppError from "../../utils/app-error.js";
import { createPayment, findPaymentByFundingId, findPaymentBySessionId, paymentsCollection, replaceCheckoutSession, webhookEventsCollection, } from "./payment.model.js";
import { canTransitionPaymentStatus, fundingStatusForPayment, matchesStripeCheckoutPrice, toStripeUnitAmount, } from "./payment.rules.js";
import { verifyStripeWebhookSignature } from "./payment.webhook.js";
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
    const payer = await db.collection("users").findOne({ _id: funding.payerId }, { projection: { email: 1 } });
    if (typeof payer?.email !== "string" || !payer.email.trim()) {
        throw new AppError(409, "CONFLICT", "The payer account does not have a usable email address");
    }
    const stripeAmount = toStripeUnitAmount(funding.amount, funding.currency);
    const stripe = getStripeClient();
    const frontendUrl = env.FRONTEND_URL.replace(/\/+$/, "");
    const checkoutParams = {
        mode: "payment",
        customer_email: payer.email,
        line_items: [{
                quantity: 1,
                price_data: {
                    currency: stripeAmount.currency,
                    unit_amount: stripeAmount.unitAmount,
                    product_data: { name: "Blood donation funding" },
                },
            }],
        success_url: `${frontendUrl}/payment-status?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${frontendUrl}/payment-status?canceled=true&fundingId=${fundingId.toString()}`,
        client_reference_id: fundingId.toString(),
        metadata: {
            fundingId: fundingId.toString(),
            payerId: funding.payerId.toString(),
        },
    };
    const existingPayment = await findPaymentByFundingId(fundingId);
    if (existingPayment) {
        if (existingPayment.status !== "pending") {
            throw new AppError(409, "CONFLICT", "This funding has already been paid or closed");
        }
        const existingSession = await stripe.checkout.sessions.retrieve(existingPayment.stripeSessionId);
        const existingSessionMatches = existingSession.client_reference_id === fundingId.toString() &&
            existingSession.metadata?.fundingId === fundingId.toString() &&
            existingSession.customer_email === payer.email &&
            matchesStripeCheckoutPrice(existingSession.amount_total, existingSession.currency, stripeAmount);
        if (existingSession.status === "open" && existingSession.url && existingSessionMatches) {
            return {
                url: existingSession.url,
                sessionId: existingSession.id,
                fundingId: fundingId.toString(),
            };
        }
        if (existingSession.status === "open") {
            await stripe.checkout.sessions.expire(existingSession.id);
        }
        else if (existingSession.status !== "expired") {
            throw new AppError(409, "CONFLICT", "Payment is processing. Refresh funding history for the verified status.");
        }
        const replacement = await stripe.checkout.sessions.create(checkoutParams, {
            idempotencyKey: `funding-${fundingId.toString()}-after-${existingSession.id}`,
        });
        if (!replacement.url) {
            throw new AppError(502, "INTERNAL_SERVER_ERROR", "Stripe did not return a checkout URL");
        }
        const updated = await replaceCheckoutSession(fundingId, existingSession.id, {
            id: replacement.id,
            paymentIntentId: typeof replacement.payment_intent === "string" ? replacement.payment_intent : null,
        });
        if (updated.matchedCount > 0) {
            return {
                url: replacement.url,
                sessionId: replacement.id,
                fundingId: fundingId.toString(),
            };
        }
        const currentPayment = await findPaymentByFundingId(fundingId);
        if (currentPayment?.status === "pending") {
            const currentSession = await stripe.checkout.sessions.retrieve(currentPayment.stripeSessionId);
            if (currentSession.status === "open" && currentSession.url) {
                return {
                    url: currentSession.url,
                    sessionId: currentSession.id,
                    fundingId: fundingId.toString(),
                };
            }
        }
        throw new AppError(409, "CONFLICT", "Checkout changed while being refreshed. Please retry.");
    }
    const checkout = await stripe.checkout.sessions.create(checkoutParams, {
        idempotencyKey: `funding-${fundingId.toString()}-initial`,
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
    try {
        await createPayment(payment);
    }
    catch (error) {
        if (typeof error !== "object" ||
            error === null ||
            !("code" in error) ||
            error.code !== 11000) {
            throw error;
        }
        const concurrentPayment = await findPaymentByFundingId(fundingId);
        if (!concurrentPayment || concurrentPayment.status !== "pending")
            throw error;
        const concurrentSession = await stripe.checkout.sessions.retrieve(concurrentPayment.stripeSessionId);
        if (concurrentSession.status === "open" && concurrentSession.url) {
            return {
                url: concurrentSession.url,
                sessionId: concurrentSession.id,
                fundingId: fundingId.toString(),
            };
        }
        throw new AppError(409, "CONFLICT", "A checkout session is already processing");
    }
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
    const stripeAmount = toStripeUnitAmount(funding.amount, funding.currency);
    const checkout = await getStripeClient().checkout.sessions.retrieve(payment.stripeSessionId);
    if (checkout.client_reference_id !== funding._id.toString() ||
        checkout.metadata?.fundingId !== funding._id.toString() ||
        !matchesStripeCheckoutPrice(checkout.amount_total, checkout.currency, stripeAmount)) {
        throw new AppError(502, "INTERNAL_SERVER_ERROR", "Stripe session does not match its funding record");
    }
    return {
        sessionId: payment.stripeSessionId,
        status: payment.status,
        sessionStatus: checkout.status,
        stripePaymentStatus: checkout.payment_status,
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
                if (!payment) {
                    throw new AppError(404, "NOT_FOUND", "Payment for Stripe event was not found");
                }
                status = event.type === "checkout.session.async_payment_failed"
                    ? "failed"
                    : checkout.payment_status === "paid" ||
                        event.type === "checkout.session.async_payment_succeeded"
                        ? "paid"
                        : null;
                paymentIntentId =
                    typeof checkout.payment_intent === "string" ? checkout.payment_intent : null;
                if (checkout.client_reference_id !== payment.fundingId.toString() ||
                    checkout.metadata?.fundingId !== payment.fundingId.toString()) {
                    throw new AppError(400, "VALIDATION_ERROR", "Stripe session funding reference did not match");
                }
                const funding = await db.collection("funding").findOne({ _id: payment.fundingId }, { session });
                if (!funding)
                    throw new AppError(404, "NOT_FOUND", "Funding record not found");
                const expected = toStripeUnitAmount(funding.amount, funding.currency);
                if (!matchesStripeCheckoutPrice(checkout.amount_total, checkout.currency, expected)) {
                    throw new AppError(400, "VALIDATION_ERROR", "Stripe session amount did not match funding");
                }
            }
            else if (event.type === "charge.refunded") {
                const charge = event.data.object;
                payment = await paymentsCollection.findOne({ stripePaymentIntentId: String(charge.payment_intent ?? "") }, { session });
                if (!payment) {
                    throw new AppError(404, "NOT_FOUND", "Payment for Stripe event was not found");
                }
                status = charge.amount_refunded >= charge.amount ? "refunded" : "partially_refunded";
                paymentIntentId = String(charge.payment_intent ?? "");
                chargeId = charge.id;
            }
            if (!payment) {
                throw new AppError(404, "NOT_FOUND", "Payment for Stripe event was not found");
            }
            await webhookEventsCollection.insertOne({ eventId: event.id, eventType: event.type, createdAt: new Date() }, { session });
            if (!status || !canTransitionPaymentStatus(payment.status, status))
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
            const fundingStatus = status ? fundingStatusForPayment(status) : null;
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
    const event = verifyStripeWebhookSignature(stripe, rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
    await updatePaymentFromEvent(event);
}
