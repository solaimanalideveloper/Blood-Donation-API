import { ObjectId } from "mongodb";
import { z } from "zod";
export const bloodGroupSchema = z.enum([
    "A+",
    "A-",
    "B+",
    "B-",
    "AB+",
    "AB-",
    "O+",
    "O-",
]);
export const requestStatusSchema = z.enum([
    "pending",
    "inprogress",
    "done",
    "canceled",
]);
const pagination = {
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
    sortBy: z.enum(["createdAt", "updatedAt"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
};
export const createRequestSchema = z.object({
    bloodGroup: bloodGroupSchema,
    district: z.string().trim().min(1).max(100),
    upazila: z.string().trim().min(1).max(100),
    units: z.number().int().positive(),
    hospitalId: z.string().refine(ObjectId.isValid).optional(),
    appointmentId: z.string().refine(ObjectId.isValid).optional(),
});
export const requestListQuerySchema = z.object({
    ...pagination,
    status: requestStatusSchema.optional(),
    bloodGroup: bloodGroupSchema.optional(),
    district: z.string().trim().min(1).optional(),
    upazila: z.string().trim().min(1).optional(),
});
export const donationListQuerySchema = z.object({
    ...pagination,
    donorId: z.string().refine(ObjectId.isValid).optional(),
    hospitalId: z.string().refine(ObjectId.isValid).optional(),
    bloodGroup: bloodGroupSchema.optional(),
});
export const idParamsSchema = z.object({
    id: z.string().refine(ObjectId.isValid, "Invalid id"),
});
export const updateStatusSchema = z.object({
    status: requestStatusSchema,
});
