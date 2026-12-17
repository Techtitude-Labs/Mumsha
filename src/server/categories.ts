import "server-only";
import { and, asc, count, eq, isNull, ne } from "drizzle-orm";
import { cache } from "react";
import type { z } from "zod";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { slugify } from "@/lib/format";
import type { categorySchema } from "@/lib/validation";
import { AppError, notFoundError } from "./errors";

export const listCategories = cache(async (includeInactive = false) => {
  return db
    .select()
    .from(categories)
    .where(includeInactive ? undefined : eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
});

export async function listCategoriesWithCounts() {
  const [rows, counts] = await Promise.all([
    listCategories(true),
    db
      .select({ categoryId: products.categoryId, total: count() })
      .from(products)
      .where(isNull(products.archivedAt))
      .groupBy(products.categoryId),
  ]);
  const byId = new Map(counts.map((c) => [c.categoryId, c.total]));
  return rows.map((row) => ({ ...row, productCount: byId.get(row.id) ?? 0 }));
}

type CategoryInput = z.output<typeof categorySchema>;

async function assertSlugFree(slug: string, exceptId?: number) {
  const [clash] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.slug, slug), exceptId ? ne(categories.id, exceptId) : undefined));
  if (clash) throw new AppError(409, "Another category already uses that web address");
}

export async function createCategory(input: CategoryInput) {
  const slug = input.slug || slugify(input.name);
  if (!slug) throw new AppError(422, "Enter a web address for this category");
  await assertSlugFree(slug);
  const [row] = await db
    .insert(categories)
    .values({ ...input, slug, imageUrl: input.imageUrl || null })
    .returning();
  return row;
}

export async function updateCategory(id: number, input: CategoryInput) {
  const slug = input.slug || slugify(input.name);
  await assertSlugFree(slug, id);
  const [row] = await db
    .update(categories)
    .set({ ...input, slug, imageUrl: input.imageUrl || null })
    .where(eq(categories.id, id))
    .returning();
  if (!row) throw notFoundError("Category");
  return row;
}

export async function deleteCategory(id: number) {
  const [used] = await db
    .select({ total: count() })
    .from(products)
    .where(eq(products.categoryId, id));
  if (used.total > 0) {
    throw new AppError(409, "Move or delete the products in this category first, or hide it instead");
  }
  const [row] = await db.delete(categories).where(eq(categories.id, id)).returning();
  if (!row) throw notFoundError("Category");
  return row;
}
