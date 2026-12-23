import * as dashboardService from "./dashboard.service.js";
import { inventorySummaryQuerySchema, statsQuerySchema, } from "./dashboard.validation.js";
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
export default { stats, inventorySummary };
