import { z } from "zod";
export const donorSearchQuerySchema = z.object({
    bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).optional(),
    district: z.string().trim().min(1).optional(),
    upazila: z.string().trim().min(1).optional(),
    availability: z
        .enum(["true", "false"])
        .transform((value) => value === "true")
        .optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
    sortBy: z.literal("createdAt").default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
