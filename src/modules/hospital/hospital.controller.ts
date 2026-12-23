import type { Request, Response } from "express";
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

export default { listHospitals, createHospital, updateHospitalStatus };
