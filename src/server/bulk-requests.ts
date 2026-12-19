import "server-only";
import { and, count, desc, eq, gte, lt, or, sql } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { db } from "@/db";
import { bulkRequests } from "@/db/schema";
import { CONTACT_CATEGORY, type BulkStatus } from "@/lib/constants";
import type { BulkRequestInput, ContactInput } from "@/lib/validation";
import { notFoundError } from "./errors";
import { getProductBySlugOrId } from "./products";

export async function createBulkRequest(input: BulkRequestInput) {
  // The product's name, picture and category come from the database, never from the browser.
  const product = await getProductBySlugOrId(String(input.productId));
  if (!product) throw notFoundError("Product");
  await db.insert(bulkRequests).values({
    customerName: input.customerName,
    organisation: input.organisation,
    email: input.email,
    phone: input.phone,
    productId: product.id,
    productName: product.name,
    productImage: product.images[0]?.url ?? null,
    categoryName: product.category.name,
    quantity: input.quantity,
    sizes: input.sizes,
    colors: input.colors,
    // Only a fabric the product really offers is kept.
    fabric: product.fabrics.includes(input.fabric) ? input.fabric : "",
    customisation: input.customisation,
    message: input.message,
  });
}

export async function createContactRequest(input: ContactInput) {
  await db.insert(bulkRequests).values({
    customerName: input.customerName,
    organisation: input.organisation,
    email: input.email,
    phone: input.phone,
    productName: input.subject,
    categoryName: CONTACT_CATEGORY,
    quantity: input.quantity,
    message: input.message,
  });
}

export type BulkFilters = { status?: BulkStatus; q?: string; from?: string; to?: string; page?: number; pageSize?: number };

/** Midnight in Sri Lanka at the start of a yyyy-mm-dd day. */
function startOfDay(day: string | undefined): Date | null {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const date = new Date(`${day}T00:00:00+05:30`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function listBulkRequests({ status, q, from, to, page = 1, pageSize = 15 }: BulkFilters = {}) {
  const term = q?.trim().slice(0, 80).toLowerCase().replace(/[\\%_]/g, "\\$&");
  const has = (column: SQLiteColumn) => sql`lower(${column}) like ${`%${term}%`} escape '\\'`;
  const start = startOfDay(from);
  const end = startOfDay(to);
  const where = and(
    status ? eq(bulkRequests.status, status) : undefined,
    start ? gte(bulkRequests.createdAt, start) : undefined,
    end ? lt(bulkRequests.createdAt, new Date(end.getTime() + 86_400_000)) : undefined,
    term
      ? or(
          has(bulkRequests.customerName),
          has(bulkRequests.organisation),
          has(bulkRequests.email),
          has(bulkRequests.phone),
          has(bulkRequests.productName),
        )
      : undefined,
  );
  const [items, [totals]] = await Promise.all([
    db
      .select()
      .from(bulkRequests)
      .where(where)
      .orderBy(desc(bulkRequests.createdAt), desc(bulkRequests.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ total: count() }).from(bulkRequests).where(where),
  ]);
  return { items, total: totals.total, page, pageCount: Math.max(1, Math.ceil(totals.total / pageSize)) };
}

export async function getBulkRequest(id: number) {
  const [row] = await db.select().from(bulkRequests).where(eq(bulkRequests.id, id));
  return row ?? null;
}

export async function updateBulkRequest(id: number, patch: { status?: BulkStatus; adminNote?: string }) {
  const [row] = await db
    .update(bulkRequests)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(bulkRequests.id, id))
    .returning();
  if (!row) throw notFoundError("Request");
  return row;
}

export async function deleteBulkRequest(id: number) {
  const [row] = await db.delete(bulkRequests).where(eq(bulkRequests.id, id)).returning();
  if (!row) throw notFoundError("Request");
  return row;
}
