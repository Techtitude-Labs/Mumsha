import { relations, sql } from "drizzle-orm";
import {
  blob,
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import {
  BANNER_PLACEMENTS,
  BULK_STATUSES,
  GENDERS,
  PRODUCT_TYPES,
  REVIEW_STATUSES,
} from "../lib/constants";

// All money columns are whole Sri Lankan rupees (integers).

const id = () => integer("id").primaryKey({ autoIncrement: true });

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

const updatedAt = () =>
  integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`)
    .$onUpdate(() => new Date());

export const admins = sqliteTable("admins", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull().default(""),
  // A password changed in the dashboard. It applies only while ADMIN_PASSWORD_HASH still equals
  // passwordBase, so running `npm run admin:setup` again takes over.
  passwordHash: text("password_hash"),
  passwordBase: text("password_base"),
  // Incremented on sign-out so previously issued session cookies stop working.
  sessionVersion: integer("session_version").notNull().default(1),
  lastLoginAt: integer("last_login_at", { mode: "timestamp" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const categories = sqliteTable("categories", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  imageUrl: text("image_url"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const products = sqliteTable(
  "products",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    team: text("team").notNull(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    league: text("league"),
    gender: text("gender", { enum: GENDERS }).notNull().default("unisex"),
    // The column keeps its old name so the live database needs no migration.
    productType: text("kit_type", { enum: PRODUCT_TYPES }),
    // Transparent cut-outs shown on the homepage clothing rail.
    railFrontUrl: text("rail_front_url"),
    railBackUrl: text("rail_back_url"),
    railSideUrl: text("rail_side_url"),
    description: text("description").notNull().default(""),
    price: integer("price").notNull(),
    discountPrice: integer("discount_price"),
    colors: text("colors", { mode: "json" }).$type<string[]>().notNull().default([]),
    features: text("features", { mode: "json" }).$type<string[]>().notNull().default([]),
    specifications: text("specifications", { mode: "json" }).$type<{ label: string; value: string }[]>().notNull().default([]),
    // Fabric choices; names from the Fabrics list on the Bulk Pricing page.
    fabrics: text("fabrics", { mode: "json" }).$type<string[]>().notNull().default([]),
    isFeatured: integer("is_featured", { mode: "boolean" }).notNull().default(false),
    isPopular: integer("is_popular", { mode: "boolean" }).notNull().default(false),
    isCurrentSeason: integer("is_current_season", { mode: "boolean" }).notNull().default(false),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    // Set instead of deleting when past orders still refer to the product.
    archivedAt: integer("archived_at", { mode: "timestamp" }),
    soldCount: integer("sold_count").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("products_category_idx").on(t.categoryId),
    index("products_active_created_idx").on(t.isActive, t.createdAt),
    index("products_sold_idx").on(t.soldCount),
    check("products_price_positive", sql`${t.price} > 0`),
    check(
      "products_discount_valid",
      sql`${t.discountPrice} is null or (${t.discountPrice} > 0 and ${t.discountPrice} < ${t.price})`,
    ),
  ],
);

export const productImages = sqliteTable(
  "product_images",
  {
    id: id(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    publicId: text("public_id"),
    alt: text("alt").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("product_images_product_idx").on(t.productId, t.sortOrder)],
);

export const productSizes = sqliteTable(
  "product_sizes",
  {
    id: id(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    size: text("size").notNull(),
    // Added to the product's price for this size (e.g. 500 for XXL).
    priceAdjustment: integer("price_adjustment").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("product_sizes_unique").on(t.productId, t.size)],
);

export const inventory = sqliteTable(
  "inventory",
  {
    id: id(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    productSizeId: integer("product_size_id")
      .notNull()
      .unique()
      .references(() => productSizes.id, { onDelete: "cascade" }),
    // Units physically in the shop.
    quantity: integer("quantity").notNull().default(0),
    // Units promised to orders that are still pending.
    reserved: integer("reserved").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(3),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("inventory_product_idx").on(t.productId),
    check("inventory_quantity_non_negative", sql`${t.quantity} >= 0`),
    check(
      "inventory_reserved_valid",
      sql`${t.reserved} >= 0 and ${t.reserved} <= ${t.quantity}`,
    ),
  ],
);

export const customers = sqliteTable("customers", {
  id: id(),
  fullName: text("full_name").notNull(),
  mobile: text("mobile").notNull().unique(),
  whatsapp: text("whatsapp"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const addresses = sqliteTable(
  "addresses",
  {
    id: id(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    line: text("line").notNull(),
    town: text("town").notNull(),
    district: text("district").notNull(),
    postalCode: text("postal_code").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("addresses_customer_idx").on(t.customerId)],
);

export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// Customer feedback, sent from a product page or entered by the shop owner.
export const reviews = sqliteTable("reviews", {
  id: id(),
  customerName: text("customer_name").notNull(),
  location: text("location").notNull().default(""),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull(),
  status: text("status", { enum: REVIEW_STATUSES }).notNull().default("pending"),
  // Set when the feedback is about one jersey.
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("reviews_status_idx").on(t.status, t.createdAt),
  index("reviews_product_idx").on(t.productId),
]);

export const banners = sqliteTable(
  "banners",
  {
    id: id(),
    placement: text("placement", { enum: BANNER_PLACEMENTS.map((p) => p.value) as [string, ...string[]] }).notNull(),
    title: text("title").notNull().default(""),
    subtitle: text("subtitle").notNull().default(""),
    ctaText: text("cta_text").notNull().default(""),
    ctaHref: text("cta_href").notNull().default(""),
    desktopImage: text("desktop_image").notNull(),
    mobileImage: text("mobile_image").notNull().default(""),
    // Which part of a wide picture stays in view on narrow screens: 0 left, 100 right.
    focus: integer("focus").notNull().default(50),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("banners_placement_idx").on(t.placement, t.isActive, t.sortOrder)],
);

export const bulkRequests = sqliteTable(
  "bulk_requests",
  {
    id: id(),
    customerName: text("customer_name").notNull(),
    organisation: text("organisation").notNull().default(""),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    // Copied, so the request stays readable if the product changes or goes.
    productName: text("product_name").notNull(),
    productImage: text("product_image"),
    categoryName: text("category_name").notNull().default(""),
    quantity: integer("quantity").notNull(),
    sizes: text("sizes", { mode: "json" }).$type<{ size: string; quantity: number }[]>().notNull().default([]),
    colors: text("colors").notNull().default(""),
    fabric: text("fabric").notNull().default(""),
    customisation: text("customisation").notNull().default(""),
    message: text("message").notNull().default(""),
    status: text("status", { enum: BULK_STATUSES }).notNull().default("new"),
    adminNote: text("admin_note").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("bulk_requests_status_idx").on(t.status, t.createdAt),
    index("bulk_requests_created_idx").on(t.createdAt),
    index("bulk_requests_product_idx").on(t.productId),
    check("bulk_requests_quantity_positive", sql`${t.quantity} > 0`),
  ],
);

export const activityLogs = sqliteTable(
  "activity_logs",
  {
    id: id(),
    adminId: integer("admin_id").references(() => admins.id, { onDelete: "set null" }),
    adminEmail: text("admin_email").notNull(),
    summary: text("summary").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("activity_logs_created_idx").on(t.createdAt)],
);

export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("reset_at").notNull(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  images: many(productImages),
  sizes: many(productSizes),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}));

export const productSizesRelations = relations(productSizes, ({ one }) => ({
  product: one(products, { fields: [productSizes.productId], references: [products.id] }),
  inventory: one(inventory, {
    fields: [productSizes.id],
    references: [inventory.productSizeId],
  }),
}));

export const inventoryRelations = relations(inventory, ({ one }) => ({
  size: one(productSizes, {
    fields: [inventory.productSizeId],
    references: [productSizes.id],
  }),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  addresses: many(addresses),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  customer: one(customers, { fields: [addresses.customerId], references: [customers.id] }),
}));

/** Uploaded pictures, kept in the database so they travel with it. Served from /media/<id>. */
export const media = sqliteTable("media", {
  id: id(),
  name: text("name").notNull(),
  mimeType: text("mime_type").notNull(),
  size: integer("size").notNull(),
  data: blob("data", { mode: "buffer" }).notNull(),
  createdAt: createdAt(),
});
