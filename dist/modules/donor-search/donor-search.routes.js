import { Router } from "express";
import validate from "../../middlewares/validate.js";
import createRateLimiter from "../../utils/rate-limit.js";
import donorSearchController from "./donor-search.controller.js";
import { donorSearchQuerySchema } from "./donor-search.validation.js";
export const donorSearchRouter = Router();
donorSearchRouter.get("/search", createRateLimiter(60_000, 60, "Too many donor searches"), validate({ query: donorSearchQuerySchema }), donorSearchController.searchDonors);
