import type { Request, Response } from "express";
import { donorSearchQuerySchema } from "./donor-search.validation.ts";
import * as donorSearchService from "./donor-search.service.ts";

const searchDonors = async (req: Request, res: Response) => {
  const filters = donorSearchQuerySchema.parse(req.query);
  const result = await donorSearchService.searchDonors(filters);
  res.status(200).json(result);
};

export default { searchDonors };
