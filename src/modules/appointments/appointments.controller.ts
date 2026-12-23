import type { Request, Response } from "express";
import * as appointmentService from "./appointments.service.ts";
import { appointmentIdParamsSchema } from "./appointments.validation.ts";

const bookAppointment = async (req: Request, res: Response) => {
  const data = await appointmentService.bookAppointment(req.body, {
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(201).json({ data });
};

const listAppointments = async (req: Request, res: Response) => {
  const data = await appointmentService.getAppointments({
    id: req.user!.id,
    role: req.user!.role,
  });
  res.status(200).json({ data });
};

const updateAppointment = async (req: Request, res: Response) => {
  const { id } = appointmentIdParamsSchema.parse(req.params);
  const data = await appointmentService.updateAppointment(
    id,
    req.body.status,
    { id: req.user!.id, role: req.user!.role },
  );
  res.status(200).json({ data });
};

export default { bookAppointment, listAppointments, updateAppointment };
