import { Router } from "express";
import validate from "../../middlewares/validate.ts";
import createRateLimiter from "../../utils/rate-limit.ts";
import donorSearchController from "./donor-search.controller.ts";
import { donorSearchQuerySchema } from "./donor-search.validation.ts";

export const donorSearchRouter = Router();

donorSearchRouter.get(
  "/search",
  createRateLimiter(60_000, 60, "Too many donor searches"),
  validate({ query: donorSearchQuerySchema }),
  donorSearchController.searchDonors,
);
