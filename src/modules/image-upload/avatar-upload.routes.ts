import express, { Router } from "express";
import avatarUploadController from "./avatar-upload.controller.ts";
import createRateLimiter from "../../utils/rate-limit.ts";

const allowedMimeTypes = [
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const avatarUploadRouter = Router();

avatarUploadRouter.post(
  "/",
  createRateLimiter(60_000, 10, "Too many avatar uploads"),
  express.raw({ type: allowedMimeTypes, limit: "5mb" }),
  avatarUploadController.upload,
);
