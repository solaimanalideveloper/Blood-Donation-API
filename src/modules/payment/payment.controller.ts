import type { Request, Response } from "express";
import * as paymentService from "./payment.service.ts";
import { sessionIdParamsSchema } from "./payment.validation.ts";

const checkout = async (req: Request, res: Response) => {
  const result = await paymentService.createCheckout(req.body, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json({ data: result });
};

const getPayment = async (req: Request, res: Response) => {
  const { sessionId } = sessionIdParamsSchema.parse(req.params);
  const result = await paymentService.getPayment(sessionId, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json({ data: result });
};

const stripeWebhook = async (req: Request, res: Response) => {
  const signature = req.headers["stripe-signature"];
  if (typeof signature !== "string" || !req.rawBody) {
    res.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Invalid Stripe webhook request" },
    });
    return;
  }
  await paymentService.handleStripeWebhook(req.rawBody, signature);
  res.status(200).json({ received: true });
};

export default { checkout, getPayment, stripeWebhook };
