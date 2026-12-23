import type { ObjectId } from "mongodb";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refunded"
  | "partially_refunded";

export interface IPayment {
  _id?: ObjectId;
  fundingId: ObjectId;
  stripeSessionId: string;
  stripePaymentIntentId: string | null;
  stripeChargeId: string | null;
  status: PaymentStatus;
  amount: number;
  currency: string;
  verifiedAt: Date | null;
  webhookEventId?: string;
  lastWebhookEvent: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CheckoutInput {
  fundingId: string;
  amount: number;
  currency: string;
}
