import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes.ts";
import { userRouter } from "../modules/user/user.routes.ts";
import { donorsRouter } from "../modules/donor/donor.routes.ts";
import { donorSearchRouter } from "../modules/donor-search/donor-search.routes.ts";
import {
  donationRequestsRouter,
  donationsRouter,
} from "../modules/donation/donation.routes.ts";
import { hospitalRouter } from "../modules/hospital/hospital.routes.ts";
import { dashboardRouter } from "../modules/dashboard/dashboard.routes.ts";
import { fundingRouter } from "../modules/funding/funding.routes.ts";
import {
  paymentRouter,
  stripeWebhookRouter,
} from "../modules/payment/payment.routes.ts";
import { contactRouter } from "../modules/contact/contact.routes.ts";
import { chatbotRouter } from "../modules/chatbot/chatbot.routes.ts";
import { inventoryRouter } from "../modules/inventory/inventory.routes.ts";
import { appointmentsRouter } from "../modules/appointments/appointments.routes.ts";
import { avatarUploadRouter } from "../modules/image-upload/avatar-upload.routes.ts";

const router = Router();

router.use("/auth", authRouter);
router.use("/users", userRouter);
router.use("/donors", donorSearchRouter);
router.use("/donors", donorsRouter);
router.use("/donation-requests", donationRequestsRouter);
router.use("/donations", donationsRouter);
router.use("/hospitals", hospitalRouter);
router.use("/dashboard", dashboardRouter);
router.use("/funding", fundingRouter);
router.use("/payments", paymentRouter);
router.use("/webhooks/stripe", stripeWebhookRouter);
router.use("/contact", contactRouter);
router.use("/chatbot", chatbotRouter);
router.use("/inventory", inventoryRouter);
router.use("/appointments", appointmentsRouter);
router.use("/uploads/avatar", avatarUploadRouter);

export default router;