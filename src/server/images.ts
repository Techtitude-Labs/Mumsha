import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems } from "@/db/schema";
import { AppError } from "./errors";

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

  if (process.env.NODE_ENV === "production") {
    throw new AppError(503, "Image storage is not set up. Add the Cloudinary environment variables.");
  }
  const name = `${randomUUID()}.${type}`;
  const folder = path.join(process.cwd(), "public", "uploads");
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, name), bytes);
  return { url: `/uploads/${name}`, publicId: null };
}

/** Best effort: removes images no longer used by a product or shown on a past order. */
export async function destroyImages(publicIds: string[]): Promise<void> {
  if (publicIds.length === 0 || !configure()) return;
  try {
    for (const publicId of publicIds) {
      const [onOrder] = await db
        .select({ id: orderItems.id })
        .from(orderItems)
        .where(sql`instr(${orderItems.imageUrl}, ${publicId}) > 0`)
        .limit(1);
      if (!onOrder) await cloudinary.uploader.destroy(publicId);
    }
  } catch (error) {
    console.error("Could not remove old images", error);
  }
}
