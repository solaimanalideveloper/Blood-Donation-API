import { ObjectId } from "mongodb";
import { z } from "zod";
const locationId = z.string().trim().min(1).max(100);
export const hospitalListQuerySchema = z.object({
    divisionId: locationId.optional(),
    districtId: locationId.optional(),
    upazilaId: locationId.optional(),
    hospitalType: z.enum(["Government", "Private", "Specialized", "Medical College"]).optional(),
    search: z.string().trim().max(200).optional(),
    includeImported: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
    status: z.enum(["approved", "pending", "rejected", "all"]).default("approved"),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
});
export const createHospitalSchema = z.object({
    name: z.string().trim().min(1).max(200),
    nameBn: z.string().trim().max(200).optional().default(""),
    hospitalType: z.enum(["Government", "Private", "Specialized", "Medical College"]),
    divisionId: locationId,
    districtId: locationId,
    upazilaId: locationId,
    address: z.string().trim().min(1).max(500),
    phone: z.string().trim().max(30).optional().default(""),
    email: z.string().trim().email().max(200).optional().or(z.literal("")).default(""),
    website: z.string().trim().max(300).optional().default("")
        .refine((value) => !value || /^https?:\/\//i.test(value), "Website must start with http:// or https://"),
    emergencyAvailable: z.boolean(),
    icuAvailable: z.boolean(),
    ambulanceAvailable: z.boolean(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    description: z.string().trim().max(3000).optional().default(""),
});
export const hospitalIdParamsSchema = z.object({
    id: z.string().refine(ObjectId.isValid, "Invalid hospital id"),
});
export const hospitalStatusSchema = z.object({
    status: z.enum(["approved", "rejected"]),
});
export const updateHospitalSchema = createHospitalSchema.partial().extend({
    verificationStatus: z.enum(["pending", "approved", "rejected"]).optional(),
});
export const hospitalReportSchema = z.object({
    reason: z.enum(["incorrect_information", "closed", "duplicate", "unsafe", "other"]),
    message: z.string().trim().max(1000).optional().default(""),
});
