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
  KIT_TYPES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  REVIEW_STATUSES,
  STOCK_STATES,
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
    kitType: text("kit_type", { enum: KIT_TYPES }),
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

export const orders = sqliteTable(
  "orders",
  {
    id: id(),
    orderNumber: text("order_number").notNull().unique(),
    // Secret that lets the buyer (and nobody else) view their order without an account.
    accessToken: text("access_token").notNull(),
    // Sent by the browser so a double-click or retry cannot create two orders.
    idempotencyKey: text("idempotency_key").notNull().unique(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    addressId: integer("address_id")
      .notNull()
      .references(() => addresses.id, { onDelete: "restrict" }),
    // Copied onto the order so later orders cannot rewrite its history.
    customerName: text("customer_name").notNull(),
    customerMobile: text("customer_mobile").notNull(),
    customerWhatsapp: text("customer_whatsapp"),
    status: text("status", { enum: ORDER_STATUSES }).notNull().default("pending"),
    stockState: text("stock_state", { enum: STOCK_STATES }).notNull().default("reserved"),
    subtotal: integer("subtotal").notNull(),
    deliveryFee: integer("delivery_fee").notNull(),
    total: integer("total").notNull(),
    instructions: text("instructions").notNull().default(""),
    adminNote: text("admin_note").notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("orders_status_idx").on(t.status),
    index("orders_created_idx").on(t.createdAt),
    index("orders_mobile_idx").on(t.customerMobile),
    index("orders_customer_idx").on(t.customerId),
  ],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: id(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    productSizeId: integer("product_size_id").references(() => productSizes.id, {
      onDelete: "set null",
    }),
    productName: text("product_name").notNull(),
    size: text("size").notNull(),
    color: text("color").notNull().default(""),
    imageUrl: text("image_url"),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotal: integer("line_total").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("order_items_order_idx").on(t.orderId),
    index("order_items_product_idx").on(t.productId),
    check("order_items_quantity_positive", sql`${t.quantity} > 0`),
  ],
);

export const payments = sqliteTable("payments", {
  id: id(),
  orderId: integer("order_id")
    .notNull()
    .unique()
    .references(() => orders.id, { onDelete: "cascade" }),
  method: text("method", { enum: PAYMENT_METHODS }).notNull(),
  status: text("status", { enum: PAYMENT_STATUSES }).notNull().default("unpaid"),
  amount: integer("amount").notNull(),
  reference: text("reference").notNull().default(""),
  paidAt: integer("paid_at", { mode: "timestamp" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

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
  orders: many(orders),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  customer: one(customers, { fields: [addresses.customerId], references: [customers.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  address: one(addresses, { fields: [orders.addressId], references: [addresses.id] }),
  items: many(orderItems),
  payment: one(payments, { fields: [orders.id], references: [payments.orderId] }),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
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
