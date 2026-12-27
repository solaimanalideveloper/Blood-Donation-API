import { ObjectId } from "mongodb";
import { z } from "zod";

export const statsQuerySchema = z
  .object({
    startDate: z.string().date().optional(),
    endDate: z.string().date().optional(),
    hospitalId: z.string().refine(ObjectId.isValid).optional(),
  })
  .refine(
    (value) =>
      !value.startDate ||
      !value.endDate ||
      value.startDate <= value.endDate,
    { path: ["endDate"], message: "endDate must be on or after startDate" },
  );

export const inventorySummaryQuerySchema = z.object({
  hospitalId: z.string().refine(ObjectId.isValid).optional(),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).optional(),
});

export const volunteerOverviewQuerySchema = z.object({
  period: z.enum(["daily", "weekly", "monthly"]).default("daily"),
});
