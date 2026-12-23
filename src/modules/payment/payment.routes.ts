import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import createRateLimiter from "../../utils/rate-limit.ts";
import paymentController from "./payment.controller.ts";
import {
  checkoutSchema,
  sessionIdParamsSchema,
} from "./payment.validation.ts";

export const paymentRouter = Router();
export const stripeWebhookRouter = Router();

paymentRouter.use(authenticate);
paymentRouter.post(
  "/checkout",
  rbac(["donor", "recipient", "hospital", "admin"]),
  createRateLimiter(60_000, 10, "Too many checkout attempts"),
  validate({ body: checkoutSchema }),
  paymentController.checkout,
);
paymentRouter.get(
  "/:sessionId",
  validate({ params: sessionIdParamsSchema }),
  paymentController.getPayment,
);

stripeWebhookRouter.post(
  "/",
  createRateLimiter(60_000, 120, "Too many webhook requests"),
  paymentController.stripeWebhook,
);
