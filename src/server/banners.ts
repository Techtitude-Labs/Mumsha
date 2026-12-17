import "server-only";
import { asc, count, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db";
import { banners } from "@/db/schema";
import type { BannerPlacement } from "@/lib/constants";
import type { BannerInput } from "@/lib/validation";
import { notFoundError } from "./errors";

const order = [asc(banners.sortOrder), asc(banners.id)];

/** Visible banners, looked up by where they appear. */
export const getHomeBanners = cache(async () => {
  const rows = await db.select().from(banners).where(eq(banners.isActive, true)).orderBy(...order);
  return (placement: BannerPlacement) => rows.filter((b) => b.placement === placement);
});

export const listBannersForAdmin = () => db.select().from(banners).orderBy(...order);

export async function countBanners() {
  const [row] = await db.select({ total: count() }).from(banners);
  return row.total;
}

export async function createBanner(input: BannerInput) {
  const [row] = await db.insert(banners).values(input).returning();
  return row;
}

export async function updateBanner(id: number, input: Partial<BannerInput>) {
  const [row] = await db.update(banners).set(input).where(eq(banners.id, id)).returning();
  if (!row) throw notFoundError("Banner");
  return row;
}

export async function deleteBanner(id: number) {
  const [row] = await db.delete(banners).where(eq(banners.id, id)).returning();
  if (!row) throw notFoundError("Banner");
  return row;
}
