import { z } from "zod";
export const signUpSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8),
    name: z.string().trim().min(1).max(100).optional(),
    role: z.enum(["donor", "recipient", "hospital"]).default("donor"),
});
export const signInSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
});
export const passwordResetSchema = z.object({
    email: z.string().email(),
});
export const verifyEmailSchema = z.object({
    token: z.string().min(1),
    callbackURL: z.string().url().optional(),
});
