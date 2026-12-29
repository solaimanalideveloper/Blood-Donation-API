import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";
import type { IPayment, PaymentStatus } from "./payment.interface.ts";

export const paymentsCollection = db.collection<IPayment>("payments");
export const webhookEventsCollection = db.collection("webhookEvents");

export function findPaymentByFundingId(fundingId: ObjectId) {
  return paymentsCollection.findOne({ fundingId });
}

export function findPaymentBySessionId(stripeSessionId: string) {
  return paymentsCollection.findOne({ stripeSessionId });
}

export function createPayment(payment: IPayment) {
  return paymentsCollection.insertOne(payment);
}

export function replaceCheckoutSession(
  fundingId: ObjectId,
  previousSessionId: string,
  nextSession: { id: string; paymentIntentId: string | null },
) {
  return paymentsCollection.updateOne(
    {
      fundingId,
      stripeSessionId: previousSessionId,
      status: "pending",
    },
    {
      $set: {
        stripeSessionId: nextSession.id,
        stripePaymentIntentId: nextSession.paymentIntentId,
        updatedAt: new Date(),
      },
    },
  );
}

export async function paymentResponseBySessionId(stripeSessionId: string) {
  const payment = await findPaymentBySessionId(stripeSessionId);
  if (!payment) return null;
  return payment;
}

export async function setPaymentStatus(
  id: ObjectId,
  status: PaymentStatus,
  fields: Partial<IPayment>,
) {
  return paymentsCollection.updateOne(
    { _id: id },
    { $set: { ...fields, status, updatedAt: new Date() } },
  );
}
