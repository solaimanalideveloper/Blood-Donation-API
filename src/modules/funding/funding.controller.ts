import type { Request, Response } from "express";
import * as fundingService from "./funding.service.ts";
import {
  fundingIdParamsSchema,
  fundingListQuerySchema,
} from "./funding.validation.ts";

const createFunding = async (req: Request, res: Response) => {
  const result = await fundingService.createFunding(req.body, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(201).json({ data: result });
};

const listFunding = async (req: Request, res: Response) => {
  const result = await fundingService.getFundingList(
    fundingListQuerySchema.parse(req.query),
    { id: req.user!.id, role: req.user!.role },
  );
  res.status(200).json(result);
};

const getFunding = async (req: Request, res: Response) => {
  const { id } = fundingIdParamsSchema.parse(req.params);
  const result = await fundingService.getFunding(id, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json({ data: result });
};

const updateFundingStatus = async (req: Request, res: Response) => {
  const { id } = fundingIdParamsSchema.parse(req.params);
  const result = await fundingService.setFundingStatus(
    id,
    req.body.status,
    { id: req.user!.id, role: req.user!.role },
  );
  res.status(200).json({ data: result, message: "Funding status updated" });
};

export default { createFunding, listFunding, getFunding, updateFundingStatus };
