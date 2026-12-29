import type { Request, Response } from "express";
import * as donationService from "./donation.service.ts";
import {
  donationListQuerySchema,
  fundableRequestListQuerySchema,
  idParamsSchema,
  requestListQuerySchema,
} from "./donation.validation.ts";
import AppError from "../../utils/app-error.ts";

const createRequest = async (req: Request, res: Response) => {
  const data = await donationService.createRequest(req.body, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(201).json({ data });
};

const updateRequest = async (req: Request, res: Response) => {
  const { id } = idParamsSchema.parse(req.params);
  const result = await donationService.updateRequest(id, req.body, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json({ data: result, message: "Donation request updated" });
};

const listRequests = async (req: Request, res: Response) => {
  const filters = requestListQuerySchema.parse(req.query);
  if (
    (filters.search || filters.startDate || filters.endDate) &&
    req.user?.role !== "admin"
  ) {
    throw new AppError(403, "FORBIDDEN", "Admin access is required for these request filters");
  }
  if (!req.user) {
    const result = await donationService.getPublicPendingRequests(filters);
    res.status(200).json(result);
    return;
  }
  const result = await donationService.getRequests(filters, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json(result);
};

const listFundableRequests = async (req: Request, res: Response) => {
  const filters = fundableRequestListQuerySchema.parse(req.query);
  const result = await donationService.getFundableRequests(filters);
  res.status(200).json(result);
};

const getRequest = async (req: Request, res: Response) => {
  const { id } = idParamsSchema.parse(req.params);
  const result = await donationService.getRequestById(id, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json({ data: result });
};

const updateRequestStatus = async (req: Request, res: Response) => {
  const { id } = idParamsSchema.parse(req.params);
  const result = await donationService.updateRequestStatus(
    id,
    req.body.status,
    {
      id: req.user!.id,
      role: req.user!.role,
      name: req.user!.name,
      email: req.user!.email,
    },
  );
  res.status(200).json({ data: result });
};

const deleteRequest = async (req: Request, res: Response) => {
  const { id } = idParamsSchema.parse(req.params);
  await donationService.deleteRequest(id, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json({ message: "Donation request deleted" });
};

const listDonations = async (req: Request, res: Response) => {
  const filters = donationListQuerySchema.parse(req.query);
  const result = await donationService.getDonations(filters, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json(result);
};

const getDonation = async (req: Request, res: Response) => {
  const { id } = idParamsSchema.parse(req.params);
  const result = await donationService.getDonationById(id, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json({ data: result });
};

export default {
  createRequest,
  updateRequest,
  listRequests,
  listFundableRequests,
  getRequest,
  updateRequestStatus,
  deleteRequest,
  listDonations,
  getDonation,
};
