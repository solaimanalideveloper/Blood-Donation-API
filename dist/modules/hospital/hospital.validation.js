import { ObjectId } from "mongodb";
import { z } from "zod";
const locationId = z.string().trim().min(1).max(100);
export const hospitalListQuerySchema = z.object({
    divisionId: locationId.optional(),
    districtId: locationId.optional(),
    upazilaId: locationId.optional(),
    status: z.enum(["approved", "pending", "rejected", "all"]).default("approved"),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
});
export const createHospitalSchema = z.object({
    name: z.string().trim().min(1).max(200),
    divisionId: locationId,
    districtId: locationId,
    upazilaId: locationId,
});
export const hospitalIdParamsSchema = z.object({
    id: z.string().refine(ObjectId.isValid, "Invalid hospital id"),
});
export const hospitalStatusSchema = z.object({
    status: z.enum(["approved", "rejected"]),
});
