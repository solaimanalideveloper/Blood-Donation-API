import { env } from "../../config/env.ts";
import AppError from "../../utils/app-error.ts";

const imageHost = "https://api.imgbb.com/1/upload";
const imageHostName = "i.ibb.co";
const uploadTimeoutMs = 15_000;

const fileExtensions: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

interface ImageBBResponse {
  success?: unknown;
  data?: { url?: unknown; display_url?: unknown };
}

export async function uploadAvatar(image: Buffer, mimeType: string): Promise<string> {
  if (!env.IMAGEBB_API_KEY) {
    throw new AppError(503, "INTERNAL_SERVER_ERROR", "Avatar uploads are not configured");
  }

  const formData = new FormData();
  formData.append(
    "image",
    new Blob([new Uint8Array(image)], { type: mimeType }),
    `avatar.${fileExtensions[mimeType]}`,
  );
  const uploadUrl = new URL(imageHost);
  uploadUrl.searchParams.set("key", env.IMAGEBB_API_KEY);

  let response: Response;
  try {
    response = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(uploadTimeoutMs),
    });
  } catch {
    throw new AppError(502, "INTERNAL_SERVER_ERROR", "The image service could not be reached");
  }

  let payload: ImageBBResponse;
  try {
    payload = (await response.json()) as ImageBBResponse;
  } catch {
    throw new AppError(502, "INTERNAL_SERVER_ERROR", "The image service returned an invalid response");
  }

  if (!response.ok || payload.success !== true) {
    throw new AppError(502, "INTERNAL_SERVER_ERROR", "The image service could not upload this image");
  }

  const imageUrl = payload.data?.display_url ?? payload.data?.url;
  if (typeof imageUrl !== "string") {
    throw new AppError(502, "INTERNAL_SERVER_ERROR", "The image service returned no image URL");
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(imageUrl);
  } catch {
    throw new AppError(502, "INTERNAL_SERVER_ERROR", "The image service returned an invalid image URL");
  }
  if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== imageHostName) {
    throw new AppError(502, "INTERNAL_SERVER_ERROR", "The image service returned an untrusted image URL");
  }

  return parsedUrl.toString();
}
