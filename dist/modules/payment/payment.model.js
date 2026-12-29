import { ObjectId } from "mongodb";
import { db } from "../../config/db.js";
export const paymentsCollection = db.collection("payments");
export const webhookEventsCollection = db.collection("webhookEvents");
export function findPaymentByFundingId(fundingId) {
    return paymentsCollection.findOne({ fundingId });
}
export function findPaymentBySessionId(stripeSessionId) {
    return paymentsCollection.findOne({ stripeSessionId });
}
export function createPayment(payment) {
    return paymentsCollection.insertOne(payment);
}
export function replaceCheckoutSession(fundingId, previousSessionId, nextSession) {
    return paymentsCollection.updateOne({
        fundingId,
        stripeSessionId: previousSessionId,
        status: "pending",
    }, {
        $set: {
            stripeSessionId: nextSession.id,
            stripePaymentIntentId: nextSession.paymentIntentId,
            updatedAt: new Date(),
        },
    });
}
export async function paymentResponseBySessionId(stripeSessionId) {
    const payment = await findPaymentBySessionId(stripeSessionId);
    if (!payment)
        return null;
    return payment;
}
export async function setPaymentStatus(id, status, fields) {
    return paymentsCollection.updateOne({ _id: id }, { $set: { ...fields, status, updatedAt: new Date() } });
}
