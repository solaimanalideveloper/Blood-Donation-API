import { ObjectId } from "mongodb";
import { z } from "zod";
export const checkoutSchema = z.object({
    fundingId: z.string().refine(ObjectId.isValid),
}).strict();
export const sessionIdParamsSchema = z.object({
    sessionId: z.string().trim().min(1).max(255),
});
