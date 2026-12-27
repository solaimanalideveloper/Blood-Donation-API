import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import optionalAuth from "../../middlewares/optional-auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import createRateLimiter from "../../utils/rate-limit.ts";
import hospitalController from "./hospital.controller.ts";
import {
  createHospitalSchema,
  hospitalIdParamsSchema,
  hospitalListQuerySchema,
  hospitalStatusSchema,
  updateHospitalSchema,
  hospitalReportSchema,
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
  createRateLimiter(15 * 60 * 1000, 10, "Too many hospital submissions"),
  validate({ body: createHospitalSchema }),
  hospitalController.createHospital,
);
hospitalRouter.get(
  "/admin/reports",
  authenticate,
  rbac(["admin"]),
  hospitalController.getReports,
);
hospitalRouter.get("/:id", optionalAuth, validate({ params: hospitalIdParamsSchema }), hospitalController.getHospital);
hospitalRouter.patch(
  "/:id/status",
  authenticate,
  rbac(["admin"]),
  validate({ params: hospitalIdParamsSchema, body: hospitalStatusSchema }),
  hospitalController.updateHospitalStatus,
);
hospitalRouter.patch(
  "/:id",
  authenticate,
  rbac(["admin"]),
  validate({ params: hospitalIdParamsSchema, body: updateHospitalSchema }),
  hospitalController.updateHospital,
);
hospitalRouter.delete(
  "/:id",
  authenticate,
  rbac(["admin"]),
  validate({ params: hospitalIdParamsSchema }),
  hospitalController.deleteHospital,
);
hospitalRouter.get(
  "/admin/duplicates",
  authenticate,
  rbac(["admin"]),
  hospitalController.getDuplicates,
);
hospitalRouter.post(
  "/:id/reports",
  authenticate,
  validate({ params: hospitalIdParamsSchema, body: hospitalReportSchema }),
  hospitalController.reportHospital,
);
