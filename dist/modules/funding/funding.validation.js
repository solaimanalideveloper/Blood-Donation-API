import { ObjectId } from "mongodb";
import { z } from "zod";
const fundingStatuses = ["pledged", "paid", "refunded", "partially_refunded", "failed"];
export const createFundingSchema = z.object({
    requestId: z.string().refine(ObjectId.isValid),
    amount: z.number().int().positive(),
    currency: z.string().regex(/^[A-Za-z]{3}$/).default("BDT"),
    purpose: z.string().trim().min(1).max(100).optional(),
});
export const fundingListQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
    sortBy: z.enum(["createdAt", "amount"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
    requestId: z.string().refine(ObjectId.isValid).optional(),
    payerId: z.string().refine(ObjectId.isValid).optional(),
    status: z.enum(fundingStatuses).optional(),
});
export const fundingIdParamsSchema = z.object({
    id: z.string().refine(ObjectId.isValid),
});
export const updateFundingStatusSchema = z.object({
    status: z.enum(fundingStatuses),
});
