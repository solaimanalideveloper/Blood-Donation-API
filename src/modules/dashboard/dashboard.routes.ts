import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import dashboardController from "./dashboard.controller.ts";
import {
  inventorySummaryQuerySchema,
  statsQuerySchema,
  volunteerOverviewQuerySchema,
} from "./dashboard.validation.ts";

export const dashboardRouter = Router();

dashboardRouter.use(authenticate);
dashboardRouter.get(
  "/stats",
  rbac(["admin", "donor", "recipient", "hospital"]),
  validate({ query: statsQuerySchema }),
  dashboardController.stats,
);
dashboardRouter.get(
  "/inventory-summary",
  rbac(["admin", "hospital"]),
  validate({ query: inventorySummaryQuerySchema }),
  dashboardController.inventorySummary,
);
dashboardRouter.get(
  "/admin-overview",
  rbac(["admin"]),
  validate({ query: volunteerOverviewQuerySchema }),
  dashboardController.adminOverview,
);
dashboardRouter.get(
  "/volunteer-overview",
  rbac(["volunteer"]),
  validate({ query: volunteerOverviewQuerySchema }),
  dashboardController.volunteerOverview,
);
