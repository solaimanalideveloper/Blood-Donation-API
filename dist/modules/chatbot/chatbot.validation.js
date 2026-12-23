import { z } from "zod";
export const chatbotMessageSchema = z.object({
    message: z.string().trim().min(1).max(1000),
});
