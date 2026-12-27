import { Router } from "express";
import authenticate from "../../middlewares/auth.ts";
import rbac from "../../middlewares/rbac.ts";
import validate from "../../middlewares/validate.ts";
import appointmentsController from "./appointments.controller.ts";
import {
  appointmentIdParamsSchema,
  appointmentStatusSchema,
  createAppointmentSchema,
} from "./appointments.validation.ts";

export const appointmentsRouter = Router();

appointmentsRouter.use(authenticate);
appointmentsRouter.use(rbac(["donor", "recipient", "hospital", "admin"]));
appointmentsRouter.get("/", appointmentsController.listAppointments);
appointmentsRouter.post(
  "/",
  validate({ body: createAppointmentSchema }),
  appointmentsController.bookAppointment,
);
appointmentsRouter.patch(
  "/:id/status",
  validate({ params: appointmentIdParamsSchema, body: appointmentStatusSchema }),
  appointmentsController.updateAppointment,
);
