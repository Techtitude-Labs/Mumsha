import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { media } from "@/db/schema";
import { AppError, notFoundError } from "./errors";

export const mediaUrl = (id: number) => `/media/${id}`;

export async function saveMedia(name: string, mimeType: string, data: Buffer) {
  const [row] = await db
    .insert(media)
    .values({ name, mimeType, size: data.length, data })
    .returning({ id: media.id });
  return row.id;
}

export async function getMedia(id: number) {
  const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  return row ?? null;
}

export async function listMedia() {
  return db
    .select({ id: media.id, name: media.name, mimeType: media.mimeType, size: media.size, createdAt: media.createdAt })
    .from(media)
    .orderBy(desc(media.createdAt), desc(media.id));
}

export async function deleteMedia(id: number) {
  if ((await usedMediaIds()).has(id)) throw new AppError(409, "This picture is still used on the website. Replace it there first.");
  const [row] = await db.delete(media).where(eq(media.id, id)).returning({ id: media.id, name: media.name });
  if (!row) throw notFoundError("Image");
  return row;
}

/** Space used by the database itself and by the stored pictures. */
export async function storageStats() {
  const [pictures] = await db
    .select({ count: sql<number>`count(*)`, bytes: sql<number>`coalesce(sum(${media.size}), 0)` })
    .from(media);
  const pageCount = await db.get<{ n: number }>(sql`select page_count as n from pragma_page_count`);
  const pageSize = await db.get<{ n: number }>(sql`select page_size as n from pragma_page_size`);
  // Deleted rows leave empty pages behind; they hold no data, so don't count them as used.
  const freePages = await db.get<{ n: number }>(sql`select freelist_count as n from pragma_freelist_count`);
  return {
    pictureCount: Number(pictures.count),
    pictureBytes: Number(pictures.bytes),
    databaseBytes: Math.max(0, Number(pageCount?.n ?? 0) - Number(freePages?.n ?? 0)) * Number(pageSize?.n ?? 0),
  };
}

/** Ids of stored pictures that a product, banner, category, setting or bulk request still points to. */
export async function usedMediaIds(): Promise<Set<number>> {
  const result = await db.all<{ v: string | null }>(sql`
    select url as v from product_images
    union all select rail_front_url from products
    union all select rail_back_url from products
    union all select rail_side_url from products
    union all select image_url from categories
    union all select desktop_image from banners
    union all select mobile_image from banners
    union all select value from site_settings
    union all select product_image from bulk_requests`);
  const used = new Set<number>();
  for (const { v } of result) {
    for (const match of String(v ?? "").matchAll(/\/media\/(\d+)/g)) used.add(Number(match[1]));
  }
  return used;
}

/** Where the data lives, without revealing any credentials. */
export function databaseLocation() {
  const url = process.env.TURSO_DATABASE_URL ?? "";
  if (url.startsWith("file:")) return { remote: false, label: "Local file (not Turso yet)" };
  try {
    new URL(url.replace(/^libsql:/, "https:"));
    return { remote: true, label: "Turso" };
  } catch {
    return { remote: false, label: "Not configured" };
  }
}
