import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { db, withTransaction, type Tx } from "@/db";
import {
  categories,
  inventory,
  productImages,
  productSizes,
  products,
  reviews,
} from "@/db/schema";
import {
  type Gender,
  type ProductType,
  PRODUCT_TYPES,
  type SortOption,
} from "@/lib/constants";
import { slugify } from "@/lib/format";
import type { ProductView } from "@/lib/types";
import type { FabricPricing } from "@/lib/bulk-pricing";
import type { ProductInput, ProductPatch } from "@/lib/validation";
import { destroyImages } from "./images";
import { AppError, notFoundError } from "./errors";
import { getSettings } from "./settings";

async function queryDetailed(options: {
  where?: SQL;
  orderBy?: SQL[];
  limit?: number;
  offset?: number;
}) {
  return db.query.products.findMany({
    ...options,
    with: {
      category: true,
      images: { orderBy: [asc(productImages.sortOrder), asc(productImages.id)] },
      sizes: { orderBy: [asc(productSizes.sortOrder), asc(productSizes.id)] },
    },
  });
}

export type ProductRecord = Awaited<ReturnType<typeof queryDetailed>>[number];

/**
 * The public shape of a product: no sales figures or hidden sizes.
 * The price comes from the product's fabrics when it has any, never from the size.
 */
export function toProductView(row: ProductRecord, fabricPricing: FabricPricing[]): ProductView {
  const byFabric = row.fabrics.length > 0;
  // A price of 0 means it was left open on the Bulk Pricing page.
  const fabricPrices = fabricPricing
    .filter((f) => row.fabrics.includes(f.name))
    .flatMap((f) => f.tiers.flatMap((t) => [t.priceFrom, t.priceTo]))
    .filter((price) => price > 0);
  const discountPrice = byFabric ? null : row.discountPrice;
  const base = discountPrice ?? row.price;
  const priceMin = byFabric ? (fabricPrices.length ? Math.min(...fabricPrices) : 0) : base;
  const priceMax = byFabric ? (fabricPrices.length ? Math.max(...fabricPrices) : 0) : base;
  const sizes = row.sizes.filter((s) => s.isActive).map((s) => ({ id: s.id, size: s.size }));
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    team: row.team,
    league: row.league,
    gender: row.gender,
    // Rows saved before product types may still hold a kit type such as "home".
    productType: PRODUCT_TYPES.find((t) => t === row.productType) ?? null,
    rail: row.railFrontUrl
      ? { front: row.railFrontUrl, back: row.railBackUrl, side: row.railSideUrl }
      : null,
    description: row.description,
    category: { name: row.category.name, slug: row.category.slug },
    price: row.price,
    discountPrice,
    priceMin,
    priceMax,
    colors: row.colors,
    features: row.features,
    specifications: row.specifications,
    images: row.images.map((i) => ({ url: i.url, alt: i.alt || row.name })),
    sizes,
    fabrics: row.fabrics,
  };
}

export type ProductFilters = {
  category?: string;
  /** Each list matches any of its values. */
  leagues?: string[];
  genders?: Gender[];
  types?: ProductType[];
  fabrics?: string[];
  /** Rupees, compared with the starting price after any discount. */
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  sort?: SortOption;
  featured?: boolean;
  currentSeason?: boolean;
  onSale?: boolean;
  excludeId?: number;
  page?: number;
  pageSize?: number;
};

function containsText(column: SQL | typeof products.name | typeof products.team, term: string) {
  const escaped = term.toLowerCase().replace(/[\\%_]/g, "\\$&");
  return sql`lower(${column}) like ${`%${escaped}%`} escape '\\'`;
}

const effectivePrice = sql`coalesce(${products.discountPrice}, ${products.price})`;

function orderFor(sort: SortOption): SQL[] {
  const newest = [desc(products.createdAt), desc(products.id)];
  switch (sort) {
    case "price-asc":
      return [asc(effectivePrice), ...newest];
    case "price-desc":
      return [desc(effectivePrice), ...newest];
    case "best-selling":
      return [desc(products.soldCount), ...newest];
    default:
      return newest;
  }
}

async function publicWhere(filters: ProductFilters): Promise<SQL | undefined> {
  const conditions: (SQL | undefined)[] = [
    eq(products.isActive, true),
    isNull(products.archivedAt),
    inArray(
      products.categoryId,
      db
        .select({ id: categories.id })
        .from(categories)
        .where(
          and(
            eq(categories.isActive, true),
            filters.category ? eq(categories.slug, filters.category) : undefined,
          ),
        ),
    ),
  ];
  if (filters.leagues?.length) conditions.push(inArray(products.league, filters.leagues));
  if (filters.genders?.length) {
    // Unisex shirts suit men and women too.
    const adults = filters.genders.some((g) => g === "men" || g === "women");
    conditions.push(
      inArray(products.gender, adults ? [...filters.genders, "unisex"] : filters.genders),
    );
  }
  if (filters.types?.length) conditions.push(inArray(products.productType, filters.types));
  if (filters.fabrics?.length) {
    conditions.push(sql`exists (select 1 from json_each(${products.fabrics}) where value in ${filters.fabrics})`);
  }
  if (filters.minPrice) conditions.push(sql`${effectivePrice} >= ${filters.minPrice}`);
  if (filters.maxPrice) conditions.push(sql`${effectivePrice} <= ${filters.maxPrice}`);
  if (filters.featured) conditions.push(eq(products.isFeatured, true));
  if (filters.currentSeason) conditions.push(eq(products.isCurrentSeason, true));
  if (filters.onSale) conditions.push(isNotNull(products.discountPrice));
  if (filters.excludeId) conditions.push(ne(products.id, filters.excludeId));
  const term = filters.q?.trim().slice(0, 80);
  if (term) conditions.push(or(containsText(products.name, term), containsText(products.team, term)));
  return and(...conditions);
}

export async function listProducts(filters: ProductFilters = {}) {
  const pageSize = Math.min(Math.max(filters.pageSize ?? 24, 1), 60);
  const page = Math.max(filters.page ?? 1, 1);
  const where = await publicWhere(filters);
  const [rows, [totals], { fabrics }] = await Promise.all([
    queryDetailed({
      where,
      orderBy: orderFor(filters.sort ?? "newest"),
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }),
    db.select({ total: count() }).from(products).where(where),
    getSettings(),
  ]);
  return {
    items: rows.map((row) => toProductView(row, fabrics)),
    total: totals.total,
    page,
    pageCount: Math.max(1, Math.ceil(totals.total / pageSize)),
  };
}

/** These products in the order given, leaving out any that are not in the shop. */
export async function listProductsByIds(ids: number[]): Promise<ProductView[]> {
  if (ids.length === 0) return [];
  const rows = await queryDetailed({ where: and(await publicWhere({}), inArray(products.id, ids)) });
  const byId = new Map(rows.map((row) => [row.id, row]));
  const { fabrics } = await getSettings();
  return ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [toProductView(row, fabrics)] : [];
  });
}

/** The filter choices ("param=value") that at least one product in the shop matches. */
export async function listFilterValues(): Promise<Set<string>> {
  const rows = await db.query.products.findMany({
    where: await publicWhere({}),
    columns: { league: true, gender: true, productType: true, fabrics: true, discountPrice: true, isCurrentSeason: true },
    with: { category: { columns: { slug: true } } },
  });
  const values = new Set<string>();
  for (const row of rows) {
    values.add(`category=${row.category.slug}`);
    values.add(`gender=${row.gender}`);
    if (row.league) values.add(`league=${row.league}`);
    if (row.productType) values.add(`type=${row.productType}`);
    if (row.discountPrice !== null) values.add("sale=1");
    for (const fabric of row.fabrics) values.add(`fabric=${fabric}`);
  }
  // A season box that every product matches would filter nothing out.
  if (rows.some((r) => r.isCurrentSeason) && rows.some((r) => !r.isCurrentSeason)) values.add("season=current");
  return values;
}

// `includeHidden` lets the homepage hero keep its jerseys after they are hidden from the shop.
export async function getProductBySlugOrId(key: string, includeHidden = false): Promise<ProductView | null> {
  const match = /^\d+$/.test(key) ? eq(products.id, Number(key)) : eq(products.slug, key);
  const where = includeHidden ? and(isNull(products.archivedAt), match) : and(await publicWhere({}), match);
  const [row] = await queryDetailed({ where, limit: 1 });
  return row ? toProductView(row, (await getSettings()).fabrics) : null;
}

// ---- Admin ----

export async function listProductsForAdmin(q?: string) {
  const term = q?.trim().slice(0, 80);
  return queryDetailed({
    where: and(
      isNull(products.archivedAt),
      term ? or(containsText(products.name, term), containsText(products.team, term)) : undefined,
    ),
    orderBy: [desc(products.createdAt), desc(products.id)],
  });
}

export async function getProductForAdmin(id: number) {
  const [row] = await queryDetailed({
    where: and(eq(products.id, id), isNull(products.archivedAt)),
    limit: 1,
  });
  return row ?? null;
}

async function uniqueSlug(tx: Tx, name: string): Promise<string> {
  const base = slugify(name) || "jersey";
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const [clash] = await tx.select({ id: products.id }).from(products).where(eq(products.slug, slug));
    if (!clash) return slug;
  }
}

async function assertCategory(tx: Tx, categoryId: number) {
  const [row] = await tx
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.id, categoryId));
  if (!row) throw new AppError(422, "That category no longer exists");
}

async function writeImages(tx: Tx, productId: number, images: ProductInput["images"]) {
  await tx.delete(productImages).where(eq(productImages.productId, productId));
  if (images.length === 0) return;
  await tx
    .insert(productImages)
    .values(images.map((image, sortOrder) => ({ ...image, productId, sortOrder })));
}

async function writeSizes(tx: Tx, productId: number, sizes: ProductInput["sizes"]) {
  const existing = await tx.select().from(productSizes).where(eq(productSizes.productId, productId));
  const kept = new Set<number>();

  for (const [sortOrder, input] of sizes.entries()) {
    const match =
      existing.find((s) => s.id === input.id) ??
      existing.find((s) => s.size.toLowerCase() === input.size.toLowerCase());
    const values = {
      size: input.size,
      priceAdjustment: input.priceAdjustment,
      sortOrder,
      isActive: true,
    };

    if (!match) {
      const [created] = await tx.insert(productSizes).values({ productId, ...values }).returning();
      kept.add(created.id);
      continue;
    }

    kept.add(match.id);
    await tx.update(productSizes).set(values).where(eq(productSizes.id, match.id));
  }

  for (const removed of existing.filter((s) => !kept.has(s.id))) {
    await tx.delete(inventory).where(eq(inventory.productSizeId, removed.id));
    await tx.delete(productSizes).where(eq(productSizes.id, removed.id));
  }
}

export async function createProduct(input: ProductInput): Promise<number> {
  return withTransaction(async (tx) => {
    await assertCategory(tx, input.categoryId);
    const { images, sizes, ...fields } = input;
    const [created] = await tx
      .insert(products)
      .values({ ...fields, slug: await uniqueSlug(tx, input.name) })
      .returning({ id: products.id });
    await writeImages(tx, created.id, images);
    await writeSizes(tx, created.id, sizes);
    return created.id;
  });
}

export async function updateProduct(id: number, patch: ProductPatch): Promise<void> {
  const removedImages = await withTransaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(products)
      .where(and(eq(products.id, id), isNull(products.archivedAt)));
    if (!current) throw notFoundError("Product");

    const { images, sizes, ...fields } = patch;
    const price = fields.price ?? current.price;
    const discount = fields.discountPrice === undefined ? current.discountPrice : fields.discountPrice;
    if (discount !== null && discount >= price) {
      throw new AppError(422, "Discounted price must be lower than the price");
    }
    if (fields.categoryId !== undefined) await assertCategory(tx, fields.categoryId);
    await tx
      .update(products)
      .set({ ...fields, updatedAt: new Date() })
      .where(eq(products.id, id));

    let removed: string[] = [];
    if (images) {
      const old = await tx.select().from(productImages).where(eq(productImages.productId, id));
      const keptUrls = new Set(images.map((i) => i.url));
      removed = old.flatMap((i) => (i.publicId && !keptUrls.has(i.url) ? [i.publicId] : []));
      await writeImages(tx, id, images);
    }
    if (sizes) await writeSizes(tx, id, sizes);
    return removed;
  });
  await destroyImages(removedImages);
}

export async function deleteProduct(id: number): Promise<{ archived: boolean }> {
  const result = await withTransaction(async (tx) => {
    const [current] = await tx
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, id), isNull(products.archivedAt)));
    if (!current) throw notFoundError("Product");

    const images = await tx.select().from(productImages).where(eq(productImages.productId, id));
    // Keep the feedback; it just no longer points at a jersey.
    await tx.update(reviews).set({ productId: null }).where(eq(reviews.productId, id));
    await tx.delete(inventory).where(eq(inventory.productId, id));
    await tx.delete(productSizes).where(eq(productSizes.productId, id));
    await tx.delete(productImages).where(eq(productImages.productId, id));
    await tx.delete(products).where(eq(products.id, id));
    return { archived: false, images: images.flatMap((i) => (i.publicId ? [i.publicId] : [])) };
  });
  await destroyImages(result.images);
  return { archived: result.archived };
}

export async function listProductPageForAdmin(filters: { q?: string; categoryId?: number; visibility?: "visible" | "hidden"; page?: number }) {
  const pageSize = 20;
  const page = Math.max(filters.page ?? 1, 1);
  const term = filters.q?.trim().slice(0, 80);
  const where = and(
    isNull(products.archivedAt),
    term ? or(containsText(products.name, term), containsText(products.team, term)) : undefined,
    filters.categoryId ? eq(products.categoryId, filters.categoryId) : undefined,
    filters.visibility ? eq(products.isActive, filters.visibility === "visible") : undefined,
  );
  const [items, [totals]] = await Promise.all([
    queryDetailed({ where, orderBy: [desc(products.createdAt), desc(products.id)], limit: pageSize, offset: (page - 1) * pageSize }),
    db.select({ total: count() }).from(products).where(where),
  ]);
  return { items, total: totals.total, page, pageCount: Math.max(1, Math.ceil(totals.total / pageSize)) };
}

/** Id and name of every product, for drop-down lists. */
export const listProductNames = () =>
  db.select({ id: products.id, name: products.name }).from(products).where(isNull(products.archivedAt)).orderBy(asc(products.name));
