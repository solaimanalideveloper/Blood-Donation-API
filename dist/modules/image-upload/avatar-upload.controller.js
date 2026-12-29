import AppError from "../../utils/app-error.js";
import { uploadAvatar } from "./avatar-upload.service.js";
const allowedMimeTypes = new Set([
    "image/avif",
    "image/gif",
    "image/jpeg",
    "image/png",
    "image/webp",
]);
async function upload(req, res) {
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
