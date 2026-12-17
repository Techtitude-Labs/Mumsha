import "server-only";
import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { and, count, desc, eq, inArray, like, or, sql, type SQL } from "drizzle-orm";
import { db, withTransaction, type Tx } from "@/db";
import {
  addresses,
  customers,
  orderItems,
  orders,
  payments,
  productImages,
  products,
  productSizes,
} from "@/db/schema";
import {
  ORDER_STATUSES,
  STATUS_TRANSITIONS,
  type OrderStatus,
} from "@/lib/constants";
import { deliveryFeeFor } from "@/lib/delivery";
import { normalizeSriLankanMobile } from "@/lib/format";
import type { QuoteLine } from "@/lib/types";
import type { CartLine, CreateOrderInput, UpdateOrderInput } from "@/lib/validation";
import { AppError, notFoundError } from "./errors";
import { getProductBySlugOrId } from "./products";
import { getSettings } from "./settings";

const MAX_PENDING_PER_MOBILE = 5;

/** Current names and prices for a cart. Prices from the browser are never used. */
export async function quoteCart(lines: CartLine[]): Promise<QuoteLine[]> {
  const ids = [...new Set(lines.map((l) => l.productId))];
  const found = new Map(
    await Promise.all(ids.map(async (id) => [id, await getProductBySlugOrId(String(id))] as const)),
  );

  return lines.map((line) => {
    const product = found.get(line.productId);
    const size = product?.sizes.find((s) => s.id === line.sizeId);
    let problem: string | null = null;
    if (!product) problem = "This jersey is no longer available";
    else if (!size) problem = "This size is no longer offered";
    else if (product.colors.length > 1 && !product.colors.includes(line.color)) {
      problem = "This colour is no longer offered";
    }

    return {
      ...line,
      name: product?.name ?? "Unavailable jersey",
      slug: product?.slug ?? "",
      image: product?.images[0]?.url ?? null,
      size: size?.size ?? "—",
      unitPrice: size?.price ?? 0,
      lineTotal: (size?.price ?? 0) * line.quantity,
      sizes: product?.sizes.map((s) => ({ id: s.id, size: s.size })) ?? [],
      problem,
    };
  });
}

// No 0/O or 1/I, so numbers are easy to read out over the phone.
const ORDER_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function newOrderNumber(now = new Date()): string {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" })
    .format(now)
    .slice(2)
    .replaceAll("-", "");
  let suffix = "";
  for (let i = 0; i < 5; i++) suffix += ORDER_ALPHABET[randomInt(ORDER_ALPHABET.length)];
  return `JS-${date}-${suffix}`;
}

async function orderItem(tx: Tx, line: CartLine) {
  const [row] = await tx
    .select({ product: products, size: productSizes })
    .from(productSizes)
    .innerJoin(products, eq(products.id, productSizes.productId))
    .where(and(eq(productSizes.id, line.sizeId), eq(products.id, line.productId)));

  if (!row || !row.size.isActive || !row.product.isActive || row.product.archivedAt) {
    throw new AppError(409, "A jersey in your cart is no longer available. Please review your cart.");
  }
  const { product, size } = row;

  let color = line.color;
  if (product.colors.length === 1) color = product.colors[0];
  else if (product.colors.length === 0) color = "";
  else if (!product.colors.includes(color)) {
    throw new AppError(409, `Please choose a colour for ${product.name}`);
  }

  const [image] = await tx
    .select({ url: productImages.url })
    .from(productImages)
    .where(eq(productImages.productId, product.id))
    .orderBy(productImages.sortOrder, productImages.id)
    .limit(1);

  const unitPrice = (product.discountPrice ?? product.price) + size.priceAdjustment;
  return {
    productId: product.id,
    productSizeId: size.id,
    productName: product.name,
    size: size.size,
    color,
    imageUrl: image?.url ?? null,
    unitPrice,
    quantity: line.quantity,
    lineTotal: unitPrice * line.quantity,
  };
}

export type CreatedOrder = { orderNumber: string; accessToken: string; created: boolean };

export async function createOrder(input: CreateOrderInput): Promise<CreatedOrder> {
  const settings = await getSettings();
  const { customer } = input;

  return withTransaction(async (tx) => {
    const [duplicate] = await tx
      .select({ orderNumber: orders.orderNumber, accessToken: orders.accessToken })
      .from(orders)
      .where(eq(orders.idempotencyKey, input.idempotencyKey));
    if (duplicate) return { ...duplicate, created: false };

    const [pending] = await tx
      .select({ total: count() })
      .from(orders)
      .where(and(eq(orders.customerMobile, customer.mobile), eq(orders.status, "pending")));
    if (pending.total >= MAX_PENDING_PER_MOBILE) {
      throw new AppError(
        429,
        "You already have several orders waiting for confirmation. Please contact us on WhatsApp.",
      );
    }

    const items = [];
    for (const line of input.items) items.push(await orderItem(tx, line));

    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const deliveryFee = deliveryFeeFor(settings, subtotal, customer.district);
    const total = subtotal + deliveryFee;

    // An existing customer record is left untouched: anyone can type any mobile number.
    await tx
      .insert(customers)
      .values({
        fullName: customer.fullName,
        mobile: customer.mobile,
        whatsapp: customer.whatsapp || null,
      })
      .onConflictDoNothing({ target: customers.mobile });
    const [record] = await tx.select().from(customers).where(eq(customers.mobile, customer.mobile));

    const [address] = await tx
      .insert(addresses)
      .values({
        customerId: record.id,
        line: customer.address,
        town: customer.town,
        district: customer.district,
        postalCode: customer.postalCode,
      })
      .returning({ id: addresses.id });

    const orderNumber = newOrderNumber();
    const accessToken = randomBytes(24).toString("base64url");
    const [order] = await tx
      .insert(orders)
      .values({
        orderNumber,
        accessToken,
        idempotencyKey: input.idempotencyKey,
        customerId: record.id,
        addressId: address.id,
        customerName: customer.fullName,
        customerMobile: customer.mobile,
        customerWhatsapp: customer.whatsapp || null,
        subtotal,
        deliveryFee,
        total,
        instructions: customer.instructions,
      })
      .returning({ id: orders.id });

    await tx.insert(orderItems).values(items.map((item) => ({ ...item, orderId: order.id })));
    await tx
      .insert(payments)
      .values({ orderId: order.id, method: input.paymentMethod, amount: total });

    return { orderNumber, accessToken, created: true };
  });
}

const detail = { items: true, address: true, payment: true } as const;

export type OrderDetail = NonNullable<Awaited<ReturnType<typeof findOrder>>>;

async function findOrder(where: SQL) {
  const row = await db.query.orders.findFirst({ where, with: detail });
  if (!row?.address || !row.payment) return null;
  return { ...row, address: row.address, payment: row.payment };
}

export const getOrderById = (id: number) => findOrder(eq(orders.id, id));

function sameSecret(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** For the buyer: needs both the order number and its secret token. */
export async function getOrderForCustomer(orderNumber: string, token: string) {
  const order = await findOrder(eq(orders.orderNumber, orderNumber));
  return order && sameSecret(order.accessToken, token) ? order : null;
}

/** Removes internal fields before an order leaves the server. */
export function publicOrder(order: OrderDetail) {
  const {
    accessToken: _accessToken,
    idempotencyKey: _idempotencyKey,
    adminNote: _adminNote,
    stockState: _stockState,
    customerId: _customerId,
    addressId: _addressId,
    ...rest
  } = order;
  return rest;
}

export async function listOrders(options: { q?: string; status?: string; page?: number }) {
  const pageSize = 25;
  const page = Math.max(options.page ?? 1, 1);
  const conditions: (SQL | undefined)[] = [];

  const status = ORDER_STATUSES.find((s) => s === options.status);
  if (status) conditions.push(eq(orders.status, status));

  const q = options.q?.trim().slice(0, 40);
  if (q) {
    // "+94 77 123 4567" should find an order stored as 0771234567.
    const mobile = normalizeSriLankanMobile(q) ?? q.replace(/[\s-]/g, "");
    const clean = (value: string) => value.replace(/[%_]/g, "");
    conditions.push(
      or(
        like(orders.orderNumber, `%${clean(q.toUpperCase())}%`),
        like(orders.customerMobile, `%${clean(mobile)}%`),
      ),
    );
  }

  const where = and(...conditions);
  const [rows, [totals]] = await Promise.all([
    db.query.orders.findMany({
      where,
      with: { payment: true, address: true },
      orderBy: [desc(orders.createdAt), desc(orders.id)],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }),
    db.select({ total: count() }).from(orders).where(where),
  ]);

  return {
    items: rows.map(({ accessToken: _t, idempotencyKey: _k, ...row }) => row),
    total: totals.total,
    page,
    pageCount: Math.max(1, Math.ceil(totals.total / pageSize)),
  };
}

type Item = typeof orderItems.$inferSelect;

/** Adds an accepted order to each product's sales figure, or takes a cancelled one off again. */
async function countSales(tx: Tx, items: Item[], sign: 1 | -1) {
  for (const item of items) {
    if (item.productId === null) continue;
    await tx
      .update(products)
      .set({
        soldCount: sql`max(0, ${products.soldCount} + ${sign * item.quantity})`,
        // Keep "last edited" meaning edited by the shop owner.
        updatedAt: sql`${products.updatedAt}`,
      })
      .where(eq(products.id, item.productId));
  }
}

export async function updateOrder(id: number, input: UpdateOrderInput) {
  await withTransaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, id));
    if (!order) throw notFoundError("Order");

    const changes: Partial<typeof orders.$inferInsert> = {};
    if (input.adminNote !== undefined) changes.adminNote = input.adminNote;

    const next: OrderStatus | undefined = input.status;
    if (next && next !== order.status) {
      if (!STATUS_TRANSITIONS[order.status].includes(next)) {
        throw new AppError(409, `An order that is ${order.status} cannot be changed to ${next}`);
      }
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));

      // Goods are made after the order, so there is no stock to move. `stockState`
      // only records whether this order is included in the sales figures.
      if (next === "cancelled") {
        if (order.stockState === "deducted") await countSales(tx, items, -1);
        changes.stockState = "released";
      } else if (order.stockState === "reserved") {
        await countSales(tx, items, 1);
        changes.stockState = "deducted";
      }
      changes.status = next;
    }

    if (Object.keys(changes).length > 0) {
      await tx.update(orders).set(changes).where(eq(orders.id, id));
    }

    if (input.paymentStatus !== undefined || input.paymentReference !== undefined) {
      const [payment] = await tx.select().from(payments).where(eq(payments.orderId, id));
      await tx
        .update(payments)
        .set({
          ...(input.paymentStatus !== undefined && {
            status: input.paymentStatus,
            paidAt: input.paymentStatus === "paid" ? (payment?.paidAt ?? new Date()) : null,
          }),
          ...(input.paymentReference !== undefined && { reference: input.paymentReference }),
        })
        .where(eq(payments.orderId, id));
    }
  });
}

export async function orderStatusCounts() {
  const rows = await db
    .select({ status: orders.status, total: count() })
    .from(orders)
    .where(inArray(orders.status, [...ORDER_STATUSES]))
    .groupBy(orders.status);
  return Object.fromEntries(rows.map((r) => [r.status, r.total])) as Partial<
    Record<OrderStatus, number>
  >;
}
