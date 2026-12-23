import { donorSearchQuerySchema } from "./donor-search.validation.js";
import * as donorSearchService from "./donor-search.service.js";
const searchDonors = async (req, res) => {
    const filters = donorSearchQuerySchema.parse(req.query);
    const result = await donorSearchService.searchDonors(filters);
    res.status(200).json(result);
};
export default { searchDonors };
