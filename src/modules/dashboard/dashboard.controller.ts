import type { Request, Response } from "express";
import * as dashboardService from "./dashboard.service.ts";
import {
  inventorySummaryQuerySchema,
  statsQuerySchema,
  volunteerOverviewQuerySchema,
} from "./dashboard.validation.ts";

const stats = async (req: Request, res: Response) => {
  const data = await dashboardService.getStats(statsQuerySchema.parse(req.query), {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json({ data });
};

const inventorySummary = async (req: Request, res: Response) => {
  const data = await dashboardService.getInventorySummary(
    inventorySummaryQuerySchema.parse(req.query),
    { id: req.user!.id, role: req.user!.role },
  );
  res.status(200).json({ data });
};

const volunteerOverview = async (req: Request, res: Response) => {
  const { period } = volunteerOverviewQuerySchema.parse(req.query);
  const data = await dashboardService.getVolunteerOverview(period);
  res.status(200).json({ data });
};

const adminOverview = async (req: Request, res: Response) => {
  const { period } = volunteerOverviewQuerySchema.parse(req.query);
  const data = await dashboardService.getAdminOverview(period);
  res.status(200).json({ data });
};

export default { stats, inventorySummary, volunteerOverview, adminOverview };
