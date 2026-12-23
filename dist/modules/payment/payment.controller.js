import * as paymentService from "./payment.service.js";
import { sessionIdParamsSchema } from "./payment.validation.js";
const checkout = async (req, res) => {
    const result = await paymentService.createCheckout(req.body, {
        id: req.user.id,
        role: req.user.role,
    });
    res.status(200).json({ data: result });
};
const getPayment = async (req, res) => {
    const { sessionId } = sessionIdParamsSchema.parse(req.params);
    const result = await paymentService.getPayment(sessionId, {
        id: req.user.id,
        role: req.user.role,
    });
    res.status(200).json({ data: result });
};
const stripeWebhook = async (req, res) => {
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
