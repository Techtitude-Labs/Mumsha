import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { AppError } from "./errors";
import { mediaUrl, saveMedia } from "./media";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

function configure(): boolean {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) return false;
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return true;
}

// Trust the file's own leading bytes rather than the browser-supplied type.
function detectType(bytes: Buffer): "jpg" | "png" | "webp" | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
    return "webp";
  }
  return null;
}

export async function uploadImage(file: File): Promise<{ url: string; publicId: string | null }> {
  if (file.size > MAX_IMAGE_BYTES) throw new AppError(413, "Images must be 4 MB or smaller");
  const bytes = Buffer.from(await file.arrayBuffer());
  const type = detectType(bytes);
  if (!type) throw new AppError(415, "Upload a JPG, PNG or WebP image");

  if (configure()) {
    const result = await new Promise<{ secure_url: string; public_id: string }>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: "jersey-store",
            resource_type: "image",
            transformation: [{ width: 1920, height: 1920, crop: "limit", quality: "auto" }],
          },
          (error, uploaded) => (error || !uploaded ? reject(error) : resolve(uploaded)),
        )
        .end(bytes);
    });
    return { url: result.secure_url, publicId: result.public_id };
  }

  // No Cloudinary: keep the picture in the database (Turso), served from /media/<id>.
  const mime = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" }[type];
  const id = await saveMedia(file.name || `upload.${type}`, mime, bytes);
  return { url: mediaUrl(id), publicId: null };
}

/** The account's current usage as Cloudinary reports it (they refresh it about once a day). */
export async function cloudinaryUsage() {
  if (!configure()) return { status: "off" as const };
  try {
    const usage = await cloudinary.api.usage({ timeout: 8000 });
    return {
      status: "ok" as const,
      plan: String(usage.plan),
      updated: String(usage.last_updated),
      files: Number(usage.resources ?? 0),
      storageBytes: Number(usage.storage?.usage ?? 0),
      // Paid plans without credits set a plain storage limit instead.
      storageLimitBytes: Number(usage.storage?.limit ?? 0),
      bandwidthBytes: Number(usage.bandwidth?.usage ?? 0),
      transformations: Number(usage.transformations?.usage ?? 0),
      credits: usage.credits?.limit ? { used: Number(usage.credits.usage), limit: Number(usage.credits.limit) } : null,
    };
  } catch (error) {
    // The SDK's error can echo the request, so only its message is logged.
    console.error("Could not read Cloudinary usage", (error as { error?: { message?: string } }).error?.message);
    return { status: "error" as const };
  }
}

/** Best effort: removes images no longer used by a product. */
export async function destroyImages(publicIds: string[]): Promise<void> {
  if (publicIds.length === 0 || !configure()) return;
  try {
    for (const publicId of publicIds) {
      await cloudinary.uploader.destroy(publicId);
    }
  } catch (error) {
    console.error("Could not remove old images", error);
  }
}
