import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import optionalAuth from "../../middlewares/optional-auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import donationController from "./donation.controller.ts";
import {
  createRequestSchema,
  donationListQuerySchema,
  fundableRequestListQuerySchema,
  idParamsSchema,
  requestListQuerySchema,
  updateRequestSchema,
  updateStatusSchema,
} from "./donation.validation.ts";

export const donationRequestsRouter = Router();
export const donationsRouter = Router();

donationRequestsRouter.post(
  "/",
  authenticate,
  rbac(["donor", "recipient", "admin"]),
  validate({ body: createRequestSchema }),
  donationController.createRequest,
);
donationRequestsRouter.patch(
  "/:id",
  authenticate,
  rbac(["donor", "recipient", "admin"]),
  validate({ params: idParamsSchema, body: updateRequestSchema }),
  donationController.updateRequest,
);
donationRequestsRouter.get(
  "/",
  optionalAuth,
  validate({ query: requestListQuerySchema }),
  donationController.listRequests,
);
donationRequestsRouter.get(
  "/fundable",
  validate({ query: fundableRequestListQuerySchema }),
  donationController.listFundableRequests,
);
donationRequestsRouter.get(
  "/:id",
  authenticate,
  validate({ params: idParamsSchema }),
  donationController.getRequest,
);
donationRequestsRouter.patch(
  "/:id/status",
  authenticate,
  rbac(["donor", "recipient", "hospital", "volunteer", "admin"]),
  validate({ params: idParamsSchema, body: updateStatusSchema }),
  donationController.updateRequestStatus,
);
donationRequestsRouter.delete(
  "/:id",
  authenticate,
  rbac(["donor", "recipient", "admin"]),
  validate({ params: idParamsSchema }),
  donationController.deleteRequest,
);

donationsRouter.use(authenticate);
donationsRouter.use(rbac(["donor", "recipient", "hospital", "admin"]));
donationsRouter.get(
  "/",
  validate({ query: donationListQuerySchema }),
  donationController.listDonations,
);
donationsRouter.get(
  "/:id",
  validate({ params: idParamsSchema }),
  donationController.getDonation,
);
