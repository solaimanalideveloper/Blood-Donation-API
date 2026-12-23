import { ObjectId } from "mongodb";
import { z } from "zod";
export const createAppointmentSchema = z.object({
    hospitalId: z.string().refine(ObjectId.isValid),
    requestId: z.string().refine(ObjectId.isValid).optional(),
    slotTime: z.string().datetime().refine((value) => new Date(value) > new Date()),
});
export const appointmentIdParamsSchema = z.object({
    id: z.string().refine(ObjectId.isValid),
});
export const appointmentStatusSchema = z.object({
    status: z.enum(["completed", "canceled", "no-show"]),
});
