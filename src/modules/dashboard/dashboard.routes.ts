import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import validate from "../../middlewares/validate.ts";
import dashboardController from "./dashboard.controller.ts";
import {
  inventorySummaryQuerySchema,
  statsQuerySchema,
} from "./dashboard.validation.ts";

export const dashboardRouter = Router();

dashboardRouter.use(authenticate);
dashboardRouter.get(
  "/stats",
  validate({ query: statsQuerySchema }),
  dashboardController.stats,
);
dashboardRouter.get(
  "/inventory-summary",
  validate({ query: inventorySummaryQuerySchema }),
  dashboardController.inventorySummary,
);
