import { ObjectId } from "mongodb";
import { z } from "zod";

const roles = ["donor", "recipient", "hospital", "volunteer", "admin"] as const;
const statuses = ["active", "blocked"] as const;
const avatarUrlSchema = z
  .string()
  .url()
  .max(2048)
  .refine((value) => ["http:", "https:"].includes(new URL(value).protocol))
  .nullable()
  .optional();

const pagination = {
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(10),
  sortBy: z.enum(["createdAt", "email", "role", "status"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
};

export const userListQuerySchema = z.object({
  ...pagination,
  role: z.enum(roles).optional(),
  status: z.enum(statuses).optional(),
  search: z.string().trim().max(100).optional(),
});

export const userIdParamsSchema = z.object({
  id: z.string().refine(ObjectId.isValid, "Invalid user id"),
});

export const adminUserUpdateSchema = z
  .object({
    role: z.enum(roles).optional(),
    status: z.enum(statuses).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "At least one field is required");

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(150).optional(),
    avatarUrl: avatarUrlSchema,
    bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).optional(),
    district: z.string().trim().min(1).max(100).optional(),
    upazila: z.string().trim().min(1).max(100).optional(),
    availability: z.boolean().optional(),
    eligibility: z.boolean().optional(),
    lastDonationDate: z.string().date().nullable().optional(),
    hospitalName: z.string().trim().min(1).max(200).optional(),
    contact: z.string().trim().min(1).max(50).optional(),
    licenseNumber: z.string().trim().max(100).nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "At least one field is required");

export const adminDonorProfileSchema = z
  .object({
    optedIn: z.boolean(),
    bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).nullable(),
    district: z.string().trim().max(100),
    upazila: z.string().trim().max(100),
    eligibility: z.boolean(),
    lastDonationDate: z.string().date().nullable(),
  })
  .strict()
  .refine(
    (profile) =>
      !profile.optedIn ||
      (profile.bloodGroup !== null &&
        profile.district.length > 0 &&
        profile.upazila.length > 0 &&
        profile.eligibility),
    {
      path: ["optedIn"],
      message: "Blood group, location and eligibility confirmation are required to opt in as a donor",
    },
  );
