import type { Request, Response } from "express";
import AppError from "../../utils/app-error.ts";
import * as hospitalService from "./hospital.service.ts";
import {
  hospitalIdParamsSchema,
  hospitalListQuerySchema,
} from "./hospital.validation.ts";

const listHospitals = async (req: Request, res: Response) => {
  const filters = hospitalListQuerySchema.parse(req.query);
  const result = await hospitalService.getHospitals(
    filters,
    req.user?.role === "admin",
  );
  res.status(200).json(result);
};

const createHospital = async (req: Request, res: Response) => {
  const result = await hospitalService.addHospital(req.body, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(201).json({ data: result });
};

const updateHospitalStatus = async (req: Request, res: Response) => {
  const { id } = hospitalIdParamsSchema.parse(req.params);
  const result = await hospitalService.setHospitalStatus(
    id,
    req.body.status,
    req.user!.id,
  );
  res.status(200).json({ data: result });
};

const getHospital = async (req: Request, res: Response) => {
  const { id } = hospitalIdParamsSchema.parse(req.params);
  const hospital = await hospitalService.getHospitalById(id);
  if ((hospital.verificationStatus ?? hospital.status) !== "approved" && req.user?.role !== "admin") {
    throw new AppError(403, "FORBIDDEN", "This hospital is not publicly verified");
  }
  res.status(200).json({ data: hospital });
};

const updateHospital = async (req: Request, res: Response) => {
  const { id } = hospitalIdParamsSchema.parse(req.params);
  const result = await hospitalService.editHospital(id, req.body, req.user!.id);
  res.status(200).json({ data: result });
};

const deleteHospital = async (req: Request, res: Response) => {
  const { id } = hospitalIdParamsSchema.parse(req.params);
  const result = await hospitalService.removeHospital(id, req.user!.id);
  res.status(200).json({ data: result });
};

const getDuplicates = async (_req: Request, res: Response) => {
  res.status(200).json({ data: await hospitalService.getDuplicateHospitals() });
};

const reportHospital = async (req: Request, res: Response) => {
  const { id } = hospitalIdParamsSchema.parse(req.params);
  const result = await hospitalService.reportHospital(id, req.body, req.user!.id);
  res.status(201).json({ data: result });
};

const getReports = async (_req: Request, res: Response) => {
  res.status(200).json({ data: await hospitalService.listHospitalReports() });
};

export default { listHospitals, createHospital, updateHospitalStatus, getHospital, updateHospital, deleteHospital, getDuplicates, reportHospital, getReports };
