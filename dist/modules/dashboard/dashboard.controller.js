import * as dashboardService from "./dashboard.service.js";
import { inventorySummaryQuerySchema, statsQuerySchema, volunteerOverviewQuerySchema, } from "./dashboard.validation.js";
const stats = async (req, res) => {
    const data = await dashboardService.getStats(statsQuerySchema.parse(req.query), {
        id: req.user.id,
        role: req.user.role,
    });
    res.status(200).json({ data });
};
const inventorySummary = async (req, res) => {
    const data = await dashboardService.getInventorySummary(inventorySummaryQuerySchema.parse(req.query), { id: req.user.id, role: req.user.role });
    res.status(200).json({ data });
};
const volunteerOverview = async (req, res) => {
    const { period } = volunteerOverviewQuerySchema.parse(req.query);
    const data = await dashboardService.getVolunteerOverview(period);
    res.status(200).json({ data });
};
const adminOverview = async (req, res) => {
    const { period } = volunteerOverviewQuerySchema.parse(req.query);
    const data = await dashboardService.getAdminOverview(period);
    res.status(200).json({ data });
};
export default { stats, inventorySummary, volunteerOverview, adminOverview };
