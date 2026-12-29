import type { Request, Response } from "express";
import AppError from "../../utils/app-error.ts";
import { uploadAvatar } from "./avatar-upload.service.ts";

const allowedMimeTypes = new Set([
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

async function upload(req: Request, res: Response) {
  const mimeType = req.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (!mimeType || !allowedMimeTypes.has(mimeType) || !Buffer.isBuffer(req.body)) {
    throw new AppError(400, "VALIDATION_ERROR", "Choose a supported image file");
  }
  if (req.body.length === 0) {
    throw new AppError(400, "VALIDATION_ERROR", "The image file is empty");
  }

  const url = await uploadAvatar(req.body, mimeType);
  res.status(201).json({ data: { url }, message: "Avatar uploaded" });
}

export default { upload };
