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
const contactNumberSchema = z
    .string()
    .trim()
    .transform((value) => value.replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit))))
    .pipe(z.string().regex(/^\+?[0-9][0-9 ()-]{6,29}$/));
const pagination = {
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
    sortBy: z.enum(["createdAt", "updatedAt"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
};
export const createRequestSchema = z.object({
    bloodGroup: bloodGroupSchema,
    division: z.string().trim().min(1).max(100),
    district: z.string().trim().min(1).max(100),
    upazila: z.string().trim().min(1).max(100),
    units: z.number().int().positive(),
    recipientName: z.string().trim().min(1).max(150).optional(),
    contactNumber: contactNumberSchema,
    hospitalName: z.string().trim().min(1).max(200).optional(),
    address: z.string().trim().min(1).max(500).optional(),
    donationDate: z.string().date().optional(),
    donationTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    requestMessage: z.string().trim().min(1).max(1000).optional(),
    hospitalId: z.string().refine(ObjectId.isValid).optional(),
    appointmentId: z.string().refine(ObjectId.isValid).optional(),
});
export const updateRequestSchema = z
    .object({
    bloodGroup: bloodGroupSchema.optional(),
    division: z.string().trim().min(1).max(100).optional(),
    district: z.string().trim().min(1).max(100).optional(),
    upazila: z.string().trim().min(1).max(100).optional(),
    units: z.number().int().positive().optional(),
    recipientName: z.string().trim().min(1).max(150).optional(),
    contactNumber: contactNumberSchema.optional(),
    hospitalName: z.string().trim().min(1).max(200).optional(),
    address: z.string().trim().min(1).max(500).optional(),
    donationDate: z.string().date().optional(),
    donationTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    requestMessage: z.string().trim().min(1).max(1000).optional(),
})
    .strict()
    .refine((value) => Object.keys(value).length > 0, "At least one field is required");
export const requestListQuerySchema = z.object({
    ...pagination,
    search: z.string().trim().min(1).max(200).optional(),
    startDate: z.string().date().optional(),
    endDate: z.string().date().optional(),
    status: requestStatusSchema.optional(),
    bloodGroup: bloodGroupSchema.optional(),
    district: z.string().trim().min(1).optional(),
    upazila: z.string().trim().min(1).optional(),
}).refine((value) => !value.startDate || !value.endDate || value.startDate <= value.endDate, { path: ["endDate"], message: "endDate must be on or after startDate" });
export const fundableRequestListQuerySchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(10),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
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
