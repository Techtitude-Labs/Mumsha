import "server-only";
import { and, count, desc, eq } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import type { ReviewStatus } from "@/lib/constants";
import type { reviewSchema } from "@/lib/validation";
import { notFoundError } from "./errors";
import { getProductBySlugOrId } from "./products";

type ReviewInput = z.output<typeof reviewSchema>;

export const listPublishedReviews = (limit = 6) =>
  db
    .select()
    .from(reviews)
    .where(eq(reviews.status, "approved"))
    .orderBy(desc(reviews.createdAt), desc(reviews.id))
    .limit(limit);

export async function getProductReviews(productId: number) {
  const items = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.status, "approved"), eq(reviews.productId, productId)))
    .orderBy(desc(reviews.createdAt), desc(reviews.id))
    .limit(100);
  const average = items.length ? items.reduce((sum, r) => sum + r.rating, 0) / items.length : 0;
  return { items, average };
}

export type ReviewFilters = { productId?: number; rating?: number; status?: ReviewStatus; page?: number; pageSize?: number };

export async function listReviewsForAdmin({ productId, rating, status, page = 1, pageSize = 15 }: ReviewFilters = {}) {
  const where = and(
    productId ? eq(reviews.productId, productId) : undefined,
    rating ? eq(reviews.rating, rating) : undefined,
    status ? eq(reviews.status, status) : undefined,
  );
  const [rows, [totals]] = await Promise.all([
    db
      .select({ review: reviews, productName: products.name })
      .from(reviews)
      .leftJoin(products, eq(products.id, reviews.productId))
      .where(where)
      .orderBy(desc(reviews.createdAt), desc(reviews.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ total: count() }).from(reviews).where(where),
  ]);
  return {
    items: rows.map((row) => ({ ...row.review, productName: row.productName })),
    total: totals.total,
    page,
    pageCount: Math.max(1, Math.ceil(totals.total / pageSize)),
  };
}

/** A review sent from the website. It stays out of sight until an admin approves it. */
export async function submitReview(input: { productId: number; customerName: string; location: string; rating: number; comment: string }) {
  if (!(await getProductBySlugOrId(String(input.productId)))) throw notFoundError("Product");
  const { productId, customerName, location, rating, comment } = input;
  await db.insert(reviews).values({ productId, customerName, location, rating, comment, status: "pending" });
}

export async function setReviewStatus(id: number, status: ReviewStatus) {
  const [row] = await db.update(reviews).set({ status }).where(eq(reviews.id, id)).returning();
  if (!row) throw notFoundError("Review");
  return row;
}

export async function createReview(input: ReviewInput) {
  const [row] = await db.insert(reviews).values(input).returning();
  return row;
}

export async function updateReview(id: number, input: ReviewInput) {
  const [row] = await db.update(reviews).set(input).where(eq(reviews.id, id)).returning();
  if (!row) throw notFoundError("Review");
  return row;
}

export async function deleteReview(id: number) {
  const [row] = await db.delete(reviews).where(eq(reviews.id, id)).returning();
  if (!row) throw notFoundError("Review");
  return row;
}
