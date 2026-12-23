import { ObjectId } from "mongodb";
import { z } from "zod";
export const createContactSchema = z.object({
    name: z.string().trim().min(1).max(100),
    email: z.string().email(),
    subject: z.string().trim().min(1).max(200),
    message: z.string().trim().min(1).max(5000),
});
export const contactListQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
    sortBy: z.literal("createdAt").default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
    status: z.enum(["new", "read", "resolved"]).optional(),
});
export const contactIdParamsSchema = z.object({
    id: z.string().refine(ObjectId.isValid),
});
export const contactStatusSchema = z.object({
    status: z.enum(["new", "read", "resolved"]),
});
