import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import fundingController from "./funding.controller.ts";
import {
  createFundingSchema,
  fundingIdParamsSchema,
  fundingListQuerySchema,
  updateFundingStatusSchema,
} from "./funding.validation.ts";

export const fundingRouter = Router();

fundingRouter.use(authenticate);
fundingRouter.use(rbac(["donor", "recipient", "hospital", "admin"]));
fundingRouter.post(
  "/",
  rbac(["donor", "recipient", "hospital", "admin"]),
  validate({ body: createFundingSchema }),
  fundingController.createFunding,
);
fundingRouter.get(
  "/",
  validate({ query: fundingListQuerySchema }),
  fundingController.listFunding,
);
fundingRouter.get(
  "/:id",
  validate({ params: fundingIdParamsSchema }),
  fundingController.getFunding,
);
fundingRouter.patch(
  "/:id/status",
  rbac(["donor", "recipient", "hospital", "admin"]),
  validate({ params: fundingIdParamsSchema, body: updateFundingStatusSchema }),
  fundingController.updateFundingStatus,
);
