import { ObjectId } from "mongodb";
import { z } from "zod";
export const inventoryIdParamsSchema = z.object({
    id: z.string().refine(ObjectId.isValid),
});
export const createInventorySchema = z.object({
    hospitalId: z.string().refine(ObjectId.isValid).optional(),
    bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]),
    units: z.number().int().nonnegative(),
    expiryDate: z
        .string()
        .datetime()
        .refine((value) => new Date(value) > new Date(), "Expiry date must be in the future"),
    lowStockThreshold: z.number().int().nonnegative().default(5),
});
export const adjustInventorySchema = z
    .object({
    unitsChange: z.number().int().refine((value) => value !== 0),
    expiryDate: z.string().datetime().optional(),
    lowStockThreshold: z.number().int().nonnegative().optional(),
})
    .refine((value) => value.expiryDate !== undefined ||
    value.lowStockThreshold !== undefined ||
    value.unitsChange !== 0, "At least one field is required");
