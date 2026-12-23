import { ObjectId } from "mongodb";
import { z } from "zod";
export const checkoutSchema = z.object({
    fundingId: z.string().refine(ObjectId.isValid),
    amount: z.number().int().positive(),
    currency: z.string().regex(/^[A-Za-z]{3}$/).default("BDT"),
});
export const sessionIdParamsSchema = z.object({
    sessionId: z.string().trim().min(1).max(255),
});
