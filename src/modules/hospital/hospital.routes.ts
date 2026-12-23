import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import optionalAuth from "../../middlewares/optional-auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import hospitalController from "./hospital.controller.ts";
import {
  createHospitalSchema,
  hospitalIdParamsSchema,
  hospitalListQuerySchema,
  hospitalStatusSchema,
} from "./hospital.validation.ts";

export const hospitalRouter = Router();

hospitalRouter.get(
  "/",
  optionalAuth,
  validate({ query: hospitalListQuerySchema }),
  hospitalController.listHospitals,
);
hospitalRouter.post(
  "/",
  authenticate,
  rbac(["donor", "recipient", "hospital", "admin"]),
  validate({ body: createHospitalSchema }),
  hospitalController.createHospital,
);
hospitalRouter.patch(
  "/:id/status",
  authenticate,
  rbac(["admin"]),
  validate({ params: hospitalIdParamsSchema, body: hospitalStatusSchema }),
  hospitalController.updateHospitalStatus,
);
