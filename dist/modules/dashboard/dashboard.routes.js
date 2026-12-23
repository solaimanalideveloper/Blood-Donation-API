import { Router } from "express";
import authenticate from "../../middlewares/auth.js";
import validate from "../../middlewares/validate.js";
import dashboardController from "./dashboard.controller.js";
import { inventorySummaryQuerySchema, statsQuerySchema, } from "./dashboard.validation.js";
export const dashboardRouter = Router();
dashboardRouter.use(authenticate);
dashboardRouter.get("/stats", validate({ query: statsQuerySchema }), dashboardController.stats);
dashboardRouter.get("/inventory-summary", validate({ query: inventorySummaryQuerySchema }), dashboardController.inventorySummary);
