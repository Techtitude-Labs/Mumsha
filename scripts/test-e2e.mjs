// End-to-end checks against the built app and a throwaway database.
// Run with: npm run build && npm test
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";

const PORT = 3123;
const BASE = `http://localhost:${PORT}`;
const dir = mkdtempSync(path.join(tmpdir(), "jersey-test-"));
const dbUrl = `file:${path.join(dir, "test.db").replaceAll("\\", "/")}`;
const EMAIL = "owner@example.test";
const PASSWORD = randomBytes(12).toString("hex");
const salt = randomBytes(16);

const env = {
  ...process.env,
  TURSO_DATABASE_URL: dbUrl,
  TURSO_AUTH_TOKEN: "",
  ADMIN_EMAIL: EMAIL,
  ADMIN_PASSWORD_HASH: `scrypt:${salt.toString("hex")}:${scryptSync(PASSWORD, salt, 64).toString("hex")}`,
  AUTH_SECRET: randomBytes(32).toString("hex"),
  CLOUDINARY_CLOUD_NAME: "",
  CLOUDINARY_API_KEY: "",
  CLOUDINARY_API_SECRET: "",
};

for (const script of ["scripts/migrate.ts", "scripts/seed.ts"]) {
  const result = spawnSync(process.execPath, ["node_modules/tsx/dist/cli.mjs", script], { env, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
}

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env });
let serverLog = "";
server.stdout.on("data", (d) => (serverLog += d));
server.stderr.on("data", (d) => (serverLog += d));
const db = createClient({ url: dbUrl });

let cookie = "";
let ip = 0;

async function call(url, { method = "GET", body, admin = false, headers = {} } = {}) {
  const response = await fetch(BASE + url, {
    method,
    redirect: "manual",
    headers: {
      ...(body && !(body instanceof FormData) && { "Content-Type": "application/json" }),
      ...(admin && { Cookie: cookie }),
      // A new address each time so the order rate limit does not interfere.
      "X-Forwarded-For": `10.0.${(ip >> 8) & 255}.${ip++ & 255}`,
      ...headers,
    },
    body: body instanceof FormData || body === undefined ? body : JSON.stringify(body),
  });
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: response.status, data, text, headers: response.headers };
}

const row = async (sql, args = []) => (await db.execute({ sql, args })).rows[0];

const orderBody = (items, mobile = "0771234567", extra = {}) => ({
  idempotencyKey: randomUUID(),
  customer: {
    fullName: "Test Buyer",
    mobile,
    whatsapp: "",
    address: "12 Temple Road",
    town: "Kegalle",
    district: "Kegalle",
    postalCode: "71000",
    instructions: "",
  },
  paymentMethod: "cod",
  items,
  ...extra,
});

let passed = 0;
let failed = 0;
async function test(name, work) {
  try {
    await work();
    passed++;
    console.log(`  ok   ${name}`);
  } catch (error) {
    failed++;
    console.log(`  FAIL ${name}\n       ${error.message.split("\n").join("\n       ")}`);
  }
}

async function main() {
  for (let i = 0; ; i++) {
    try {
      await fetch(`${BASE}/api/categories`);
      break;
    } catch {
      if (i > 100) throw new Error(`Server did not start:\n${serverLog}`);
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  let product, other, line;

  await test("public product list hides internal fields", async () => {
    const res = await call("/api/products?pageSize=60");
    assert.equal(res.status, 200);
    assert.equal(res.data.total, 14);
    assert.doesNotMatch(res.text, /reserved|soldCount|publicId|lowStock/);
    product = res.data.items.find((p) => p.slug === "2006-japan-jersey");
    other = res.data.items.find((p) => p.slug === "brazil-home-jersey");
    line = { productId: product.id, sizeId: product.sizes[1].id, color: "", quantity: 2 };
  });

  await test("sorting, filtering and search work", async () => {
    const asc = (await call("/api/products?sort=price-asc&pageSize=60")).data.items.map((p) => p.priceMin);
    assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
    const desc = (await call("/api/products?sort=price-desc&pageSize=60")).data.items.map((p) => p.priceMin);
    assert.deepEqual(desc, [...desc].sort((a, b) => b - a));
    assert.equal((await call("/api/products?category=training")).data.total, 2);
    assert.equal((await call("/api/products?q=japan")).data.total, 1);
    assert.equal((await call("/api/products?q=%25")).data.total, 0);
    assert.equal((await call("/api/products?sale=1")).data.total, 4);
  });

  await test("anonymous visitors cannot change or read private data", async () => {
    const attempts = [
      ["/api/products", "POST"],
      [`/api/products/${product.id}`, "PATCH"],
      [`/api/products/${product.id}`, "DELETE"],
      ["/api/categories", "POST"],
      ["/api/categories/1", "PATCH"],
      ["/api/categories/1", "DELETE"],
      ["/api/orders", "GET"],
      ["/api/orders/1", "GET"],
      ["/api/orders/1", "PATCH"],
      ["/api/admin/settings", "PATCH"],
      ["/api/admin/reviews", "POST"],
      ["/api/admin/reviews/1", "DELETE"],
      ["/api/admin/uploads", "POST"],
    ];
    for (const [url, method] of attempts) {
      const res = await call(url, { method, body: method === "GET" ? undefined : {} });
      assert.equal(res.status, 401, `${method} ${url} gave ${res.status}`);
    }
    for (const url of ["/admin", "/admin/orders", "/admin/settings"]) {
      const res = await call(url);
      assert.equal(res.status, 307, url);
      assert.match(res.headers.get("location"), /\/admin\/login$/);
    }
    const forged = await call("/api/orders", { headers: { Cookie: "admin_session=forged" } });
    assert.equal(forged.status, 401);
  });

  await test("checkout input is validated on the server", async () => {
    const bad = orderBody([line], "12345");
    const res = await call("/api/orders", { method: "POST", body: bad });
    assert.equal(res.status, 422);
    assert.ok(res.data.fields["customer.mobile"]);
    assert.equal((await call("/api/orders", { method: "POST", body: orderBody([]) })).status, 422);
    assert.equal((await call("/api/orders", { method: "POST", body: orderBody([{ ...line, quantity: -1 }]) })).status, 422);
    const mismatched = orderBody([{ ...line, productId: other.id }]);
    assert.equal((await call("/api/orders", { method: "POST", body: mismatched })).status, 409);
  });

  let first;
  await test("an order ignores prices sent by the browser", async () => {
    const body = orderBody([{ ...line, unitPrice: 1 }], "+94 77 123 4567", { total: 1 });
    const res = await call("/api/orders", { method: "POST", body });
    assert.equal(res.status, 201, res.text);
    assert.match(res.data.orderNumber, /^JS-\d{6}-[2-9A-Z]{5}$/);
    first = res.data;
    const again = await call("/api/orders", { method: "POST", body });
    assert.equal(again.status, 200);
    assert.equal(again.data.orderNumber, first.orderNumber);

    const saved = await row("select * from orders where order_number = ?", [first.orderNumber]);
    first.id = saved.id;
    assert.equal(saved.subtotal, 16800);
    assert.equal(saved.delivery_fee, 450);
    assert.equal(saved.total, 17250);
    assert.equal(saved.customer_mobile, "0771234567");
    assert.equal((await row("select count(*) n from orders")).n, 1);
  });

  await test("only the buyer's secret token opens an order", async () => {
    assert.equal((await call(`/api/orders/${first.orderNumber}?token=wrong`)).status, 404);
    assert.equal((await call(`/api/orders/${first.orderNumber}`)).status, 401);
    const res = await call(`/api/orders/${first.orderNumber}?token=${first.accessToken}`);
    assert.equal(res.status, 200);
    assert.doesNotMatch(res.text, /accessToken|adminNote|idempotency/);
    const page = await call(`/order/${first.orderNumber}?token=${first.accessToken}`);
    assert.equal(page.status, 200);
    assert.match(page.text, new RegExp(first.orderNumber));
    assert.doesNotMatch((await call(`/order/${first.orderNumber}?token=nope`)).text, /Temple Road/);
  });

  await test("admin sign-in", async () => {
    const wrong = await call("/api/auth/login", { method: "POST", body: { email: EMAIL, password: "nope" } });
    assert.equal(wrong.status, 401);
    const res = await call("/api/auth/login", { method: "POST", body: { email: EMAIL, password: PASSWORD } });
    assert.equal(res.status, 200, res.text);
    const header = res.headers.get("set-cookie");
    assert.match(header, /HttpOnly/i);
    assert.match(header, /Secure/i);
    assert.match(header, /SameSite=lax/i);
    cookie = header.split(";")[0];
  });

  await test("cross-site requests are blocked even with a valid session", async () => {
    const res = await call(`/api/orders/${first.id}`, {
      method: "PATCH",
      admin: true,
      body: { status: "cancelled" },
      headers: { Origin: "https://evil.example" },
    });
    assert.equal(res.status, 403);
  });

  const patchOrder = (id, body) => call(`/api/orders/${id}`, { method: "PATCH", admin: true, body });

  await test("accepting an order counts as a sale; cancelling takes it off", async () => {
    const sold = async () => (await row("select sold_count n from products where id = ?", [product.id])).n;
    assert.equal((await patchOrder(first.id, { status: "delivered" })).status, 409);
    assert.equal((await patchOrder(first.id, { status: "confirmed" })).status, 200);
    assert.equal(await sold(), 2);
    assert.equal((await patchOrder(first.id, { status: "confirmed" })).status, 200);
    assert.equal(await sold(), 2, "repeating must not count twice");
    assert.equal((await patchOrder(first.id, { status: "shipped" })).status, 200);
    assert.equal((await patchOrder(first.id, { status: "cancelled" })).status, 200);
    assert.equal(await sold(), 0);
    assert.equal((await patchOrder(first.id, { status: "confirmed" })).status, 409);
  });

  await test("payment status and order search", async () => {
    const paid = await patchOrder(first.id, { paymentStatus: "paid", paymentReference: "SLIP-1" });
    assert.equal(paid.status, 200);
    assert.equal(paid.data.order.payment.status, "paid");
    assert.ok(paid.data.order.payment.paidAt);
    for (const q of [first.orderNumber, "077 123 4567", "%2B94771234567", "1234567"]) {
      const res = await call(`/api/orders?q=${encodeURIComponent(decodeURIComponent(q))}`, { admin: true });
      assert.equal(res.data.total, 1, `search ${q}`);
    }
    assert.equal((await call("/api/orders?q=0700000000", { admin: true })).data.total, 0);
  });

  await test("cart quote reports live prices and problems", async () => {
    const res = await call("/api/cart/quote", {
      method: "POST",
      body: { items: [line, { productId: product.id, sizeId: product.sizes[2].id, color: "", quantity: 1 }] },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.lines[0].unitPrice, 8400);
    assert.equal(res.data.lines[0].problem, null);
    assert.equal(res.data.lines[1].problem, null);
  });

  let created;
  await test("admin can add, edit and delete a product", async () => {
    const input = {
      name: "Test Jersey",
      team: "Test FC",
      categoryId: 1,
      league: null,
      description: "",
      price: 5000,
      discountPrice: null,
      colors: ["Red", "Blue"],
      isFeatured: false,
      isPopular: false,
      isCurrentSeason: false,
      isActive: true,
      images: [],
      sizes: [
        { size: "M", priceAdjustment: 0 },
        { size: "L", priceAdjustment: 300 },
      ],
    };
    const invalid = await call("/api/products", { method: "POST", admin: true, body: { ...input, discountPrice: 6000 } });
    assert.equal(invalid.status, 422);
    const res = await call("/api/products", { method: "POST", admin: true, body: input });
    assert.equal(res.status, 201, res.text);
    created = res.data.product;

    const edit = await call(`/api/products/${created.id}`, {
      method: "PATCH",
      admin: true,
      body: { discountPrice: 4500, sizes: [{ id: created.sizes[0].id, size: "M", priceAdjustment: 0 }] },
    });
    assert.equal(edit.status, 200, edit.text);
    assert.equal(edit.data.product.sizes.length, 1);
    const tooHigh = await call(`/api/products/${created.id}`, { method: "PATCH", admin: true, body: { price: 4000 } });
    assert.equal(tooHigh.status, 422);

    const noColour = orderBody([{ productId: created.id, sizeId: created.sizes[0].id, color: "", quantity: 1 }], "0730000000");
    assert.equal((await call("/api/orders", { method: "POST", body: noColour })).status, 409);

    const removed = await call(`/api/products/${created.id}`, { method: "DELETE", admin: true });
    assert.deepEqual(removed.data, { archived: false });
  });

  await test("deleting a product with orders archives it and keeps history", async () => {
    assert.equal((await call("/api/orders", { method: "POST", body: orderBody([line], "0710000000") })).status, 201);
    const res = await call(`/api/products/${product.id}`, { method: "DELETE", admin: true });
    assert.deepEqual(res.data, { archived: true });
    assert.equal((await call(`/api/products/${product.id}`)).status, 404);
    assert.equal((await row("select count(*) n from order_items where product_id = ?", [product.id])).n, 2);
    const pending = await row("select id from orders where status = 'pending' limit 1");
    assert.equal((await patchOrder(pending.id, { status: "confirmed" })).status, 200);
  });

  await test("categories and settings", async () => {
    const category = await call("/api/categories", { method: "POST", admin: true, body: { name: "Kids Kits" } });
    assert.equal(category.status, 201, category.text);
    assert.equal(category.data.category.slug, "kids-kits");
    assert.equal((await call("/api/categories", { method: "POST", admin: true, body: { name: "Kids Kits" } })).status, 409);
    assert.equal((await call("/api/categories/1", { method: "DELETE", admin: true })).status, 409);
    assert.equal((await call(`/api/categories/${category.data.category.id}`, { method: "DELETE", admin: true })).status, 200);

    const settings = await call("/api/admin/settings", {
      method: "PATCH",
      admin: true,
      body: { whatsappNumber: "077 765 4321", shopName: "Village Sports" },
    });
    assert.equal(settings.status, 200, settings.text);
    const home = await call("/");
    assert.match(home.text, /Village Sports/);
    assert.match(home.text, /wa\.me\/94777654321/);
    const script = await call("/api/admin/settings", { method: "PATCH", admin: true, body: { instagramUrl: "javascript:alert(1)" } });
    assert.equal(script.status, 422);
  });

  await test("shop filters match any ticked value", async () => {
    const total = async (query) => (await call(`/api/products?pageSize=60&${query}`)).data.total;
    const laLiga = await total("league=la-liga");
    const serieA = await total("league=serie-a");
    assert.equal(await total("league=la-liga&league=serie-a"), laLiga + serieA);
    assert.equal(await total("type=polo"), 0);
    assert.ok((await total("type=jersey")) > 0);
    // Unisex shirts show for men, but not under Kids.
    assert.equal(await total("gender=men"), await total(""));
    assert.equal(await total("gender=kids"), 0);
    const page = await call("/shop?league=la-liga&league=serie-a&type=jersey");
    assert.equal(page.status, 200);
  });

  await test("editing keeps filter and rail fields; reviews follow their jersey", async () => {
    const target = (await call("/api/products?q=chelsea")).data.items[0];
    assert.equal(target.productType, "jersey");
    const edit = await call(`/api/products/${target.id}`, { method: "PATCH", admin: true, body: { team: "Chelsea" } });
    assert.equal(edit.data.product.productType, "jersey");
    assert.match(edit.data.product.railFrontUrl, /rail-front/);

    const added = await call("/api/products", {
      method: "POST",
      admin: true,
      body: {
        name: "Reviewed Jersey", team: "Test FC", categoryId: 1, league: null, description: "", price: 5000,
        discountPrice: null, colors: [], isFeatured: false, isPopular: false, isCurrentSeason: false, isActive: true,
        images: [], sizes: [{ size: "M", priceAdjustment: 0 }],
      },
    });
    assert.equal(added.status, 201, added.text);
    const { id, slug } = added.data.product;
    const review = await call("/api/admin/reviews", {
      method: "POST",
      admin: true,
      body: { customerName: "Test Person", rating: 4, comment: "Fits very well", productId: id },
    });
    assert.equal(review.status, 201, review.text);
    assert.match((await call(`/product/${slug}`)).text, /Fits very well/);
    assert.doesNotMatch((await call("/product/brazil-home-jersey")).text, /Fits very well/);
    assert.equal((await call(`/api/products/${id}`, { method: "DELETE", admin: true })).status, 200);
    assert.equal((await row("select product_id from reviews where id = ?", [review.data.review.id])).product_id, null);
  });

  await test("uploads reject non-images and need Cloudinary in production", async () => {
    const send = (bytes, type) => {
      const form = new FormData();
      form.append("file", new Blob([bytes], { type }), "x.png");
      return call("/api/admin/uploads", { method: "POST", admin: true, body: form });
    };
    assert.equal((await send("<svg onload=alert(1)>", "image/png")).status, 415);
    assert.equal((await send(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0]), "image/png")).status, 503);
  });

  const valid = { customerName: "Nimal Perera", organisation: "Test School", email: "nimal@example.test", phone: "077 123 4567", quantity: 20, sizes: [{ size: "M", quantity: 12 }], colors: "Blue", customisation: "Names on back", message: "Needed in June", website: "" };

  await test("visitors can send a bulk request that only an admin can manage", async () => {
    const target = (await call("/api/products?q=chelsea")).data.items[0];
    const send = (extra) => call("/api/bulk-requests", { method: "POST", body: { ...valid, productId: target.id, ...extra } });
    assert.equal((await send({ email: "not-an-email" })).status, 422);
    assert.equal((await send({ phone: "call me" })).status, 422);
    assert.equal((await send({ sizes: [{ size: "M", quantity: 21 }] })).status, 422);
    assert.equal((await send({ website: "spam" })).status, 422);
    const sent = await send({ productName: "Forged name", status: "confirmed", adminNote: "forged" });
    assert.equal(sent.status, 201, sent.text);
    const saved = await row("select * from bulk_requests");
    assert.deepEqual([saved.status, saved.product_name, saved.admin_note], ["new", target.name, ""]);

    const url = `/api/bulk-requests/${saved.id}`;
    assert.equal((await call(url, { method: "PATCH", body: { status: "quoted" } })).status, 401);
    assert.equal((await call(url, { method: "DELETE" })).status, 401);
    assert.equal((await call("/api/admin/notifications")).status, 401);
    assert.equal((await call("/api/admin/notifications", { admin: true })).data.newRequests, 1);

    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" }).format(new Date());
    const list = async (query) => (await call(`/admin/bulk-requests?${query}`, { admin: true })).text;
    assert.match(await list(`q=test+school&status=new&from=${day}&to=${day}`), /Nimal Perera/);
    assert.doesNotMatch(await list("status=quoted"), /Nimal Perera/);
    assert.doesNotMatch(await list("to=2000-01-01"), /Nimal Perera/);
    assert.match(await list("page=1"), /Nimal Perera/);
    assert.match((await call(`/admin/bulk-requests/${saved.id}`, { admin: true })).text, /wa\.me\/94771234567/);

    assert.equal((await call(url, { method: "PATCH", admin: true, body: { status: "contacted", adminNote: "Rang them" } })).status, 200);
    assert.equal((await row("select admin_note n from bulk_requests")).n, "Rang them");
    assert.equal((await call(url, { method: "DELETE", admin: true })).status, 200);
    assert.equal((await row("select count(*) n from bulk_requests")).n, 0);
  });

  await test("a visitor's review stays hidden until approved", async () => {
    const target = (await call("/api/products?q=chelsea")).data.items[0];
    const body = { productId: target.id, customerName: "Kamal", rating: 5, comment: "Lovely stitching indeed", status: "approved" };
    assert.equal((await call("/api/reviews", { method: "POST", body: { ...body, rating: 9 } })).status, 422);
    assert.equal((await call("/api/reviews", { method: "POST", body })).status, 201);
    const saved = await row("select id, status from reviews where customer_name = 'Kamal'");
    assert.equal(saved.status, "pending");
    const page = async () => (await call(`/product/${target.slug}`)).text;
    assert.doesNotMatch(await page(), /Lovely stitching/);
    const set = (status) => call(`/api/admin/reviews/${saved.id}`, { method: "PATCH", admin: true, body: { status } });
    assert.equal((await set("approved")).status, 200);
    assert.match(await page(), /Lovely stitching/);
    assert.equal((await set("hidden")).status, 200);
    assert.doesNotMatch(await page(), /Lovely stitching/);
  });

  await test("banners drive the homepage", async () => {
    assert.match((await call("/")).text, /Wear your flag/);
    const banner = { placement: "promo_season", title: "Monsoon Offer", subtitle: "", ctaText: "See it", ctaHref: "/shop?sale=1", desktopImage: "/demo/photos/season.webp", mobileImage: "/demo/photos/retro.webp", focus: 50, sortOrder: 5, isActive: true };
    assert.equal((await call("/api/admin/banners", { method: "POST", body: banner })).status, 401);
    for (const ctaHref of ["javascript:alert(1)", "//evil.example"]) {
      assert.equal((await call("/api/admin/banners", { method: "POST", admin: true, body: { ...banner, ctaHref } })).status, 422, ctaHref);
    }
    const added = await call("/api/admin/banners", { method: "POST", admin: true, body: banner });
    assert.equal(added.status, 201, added.text);
    assert.match((await call("/")).text, /Monsoon Offer/);
    const url = `/api/admin/banners/${added.data.banner.id}`;
    assert.equal((await call(url, { method: "PATCH", admin: true, body: { isActive: false } })).status, 200);
    assert.doesNotMatch((await call("/")).text, /Monsoon Offer/);
    assert.equal((await call(url, { method: "PATCH", admin: true, body: { ...banner, placement: "hero" } })).status, 200);
    assert.match((await call("/")).text, /<h1[^>]*>Monsoon Offer/);
    assert.equal((await call(url, { method: "DELETE", admin: true })).status, 200);
    assert.doesNotMatch((await call("/")).text, /Monsoon Offer/);
  });

  await test("specifications, currency and activity log", async () => {
    const target = (await call("/api/products?q=chelsea")).data.items[0];
    const edit = await call(`/api/products/${target.id}`, { method: "PATCH", admin: true, body: { features: ["Quick drying"], specifications: [{ label: "Fabric", value: "Recycled polyester" }] } });
    assert.equal(edit.status, 200, edit.text);
    const page = (await call(`/product/${target.slug}`)).text;
    assert.match(page, /Quick drying/);
    assert.match(page, /Recycled polyester/);
    assert.equal((await call("/api/admin/settings", { method: "PATCH", admin: true, body: { currency: "Rs" } })).status, 200);
    assert.match((await call(`/product/${target.slug}`)).text, /Rs(\u00a0|&nbsp;|\u00a0)[0-9]/);
    await call("/api/admin/settings", { method: "PATCH", admin: true, body: { currency: "LKR" } });
    assert.ok((await row("select count(*) n from activity_logs")).n > 5);
  });

  await test("a password changed in the dashboard replaces the old one", async () => {
    const change = (body) => call("/api/admin/profile", { method: "POST", admin: true, body });
    assert.equal((await change({ currentPassword: "wrong", newPassword: "another-long-password" })).status, 422);
    const res = await change({ currentPassword: PASSWORD, newPassword: "another-long-password" });
    assert.equal(res.status, 200, res.text);
    const old = cookie;
    cookie = res.headers.get("set-cookie").split(";")[0];
    assert.equal((await call("/api/orders", { admin: true })).status, 200);
    assert.equal((await call("/api/orders", { headers: { Cookie: old } })).status, 401);
    const login = (password) => call("/api/auth/login", { method: "POST", body: { email: EMAIL, password } });
    assert.equal((await login(PASSWORD)).status, 401);
    assert.equal((await login("another-long-password")).status, 200);
  });

  await test("bulk price ranges are checked, saved and shown on the product page", async () => {
    const save = (bulkPricing) => call("/api/admin/settings", { method: "PATCH", admin: true, body: { bulkPricing } });
    const tier = (minQty, maxQty, priceFrom = 0, priceTo = 0) => ({ minQty, maxQty, priceFrom, priceTo });
    assert.equal((await save([tier(10, 50), tier(50, 0)])).status, 422, "overlap");
    assert.equal((await save([tier(10, 0), tier(60, 0)])).status, 422, "open range before another");
    assert.equal((await save([tier(20, 10)])).status, 422, "backwards quantity");
    assert.equal((await save([tier(10, 0, 2000, 1500)])).status, 422, "backwards price");
    assert.equal((await save([tier(50, 0), tier(10, 49, 1800, 2200)])).status, 200);
    const page = (await call("/product/brazil-home-jersey")).text;
    assert.match(page, /Bulk price per piece/);
    assert.match(page, /1,800/);
    assert.match(page, /To be discussed/);
    assert.equal((await save([])).status, 200);
    assert.doesNotMatch((await call("/product/brazil-home-jersey")).text, /Bulk price per piece/);
  });

  await test("leagues and companies are edited from the dashboard", async () => {
    const save = (body) => call("/api/admin/settings", { method: "PATCH", admin: true, body });
    assert.equal((await save({ leagues: [{ slug: "", name: "", logoUrl: "" }] })).status, 422);
    assert.equal((await save({ companies: [{ name: "Acme", logoUrl: "https://example.com/x.png" }] })).status, 422);
    const saved = await save({
      leagues: [{ slug: "la-liga", name: "La Liga", logoUrl: "" }, { slug: "", name: "Super League", logoUrl: "/logos/L-1.jpg" }],
      companies: [{ name: "Acme Sports", logoUrl: "" }],
    });
    assert.equal(saved.status, 200, saved.text);
    assert.equal(saved.data.settings.leagues[1].slug, "super-league");
    const home = (await call("/")).text;
    assert.match(home, /league=super-league/);
    assert.match(home, /Acme Sports/);
    assert.match((await call("/admin/products/new", { admin: true })).text, /Super League/);
    const target = (await call("/api/products?q=chelsea")).data.items[0];
    const edit = await call(`/api/products/${target.id}`, { method: "PATCH", admin: true, body: { league: "super-league" } });
    assert.equal(edit.status, 200, edit.text);
    assert.equal((await call("/api/products?league=super-league")).data.total, 1);
    assert.equal((await save({ companies: [] })).status, 200);
    assert.doesNotMatch((await call("/")).text, /Companies We Have Worked With/);
  });

  await test("public forms are rate limited", async () => {
    let last;
    for (let i = 0; i < 6; i++) {
      last = await call("/api/reviews", { method: "POST", body: { productId: 999999, customerName: "Bot", rating: 1, comment: "spam spam" }, headers: { "X-Forwarded-For": "198.51.100.7" } });
    }
    assert.equal(last.status, 429);
  });

  await test("every page renders", async () => {
    const pages = ["/", "/shop", "/shop?category=retro&sort=best-selling", "/product/brazil-home-jersey", "/saved", "/about", "/delivery-info", "/privacy"];
    for (const url of pages) assert.equal((await call(url)).status, 200, url);
    const adminPages = ["/admin", "/admin/orders", `/admin/orders/${first.id}`, "/admin/products", "/admin/products/new", `/admin/products/${other.id}`, "/admin/categories", "/admin/reviews", "/admin/reviews?status=pending&rating=5&page=2", "/admin/settings", "/admin/banners", "/admin/bulk-requests", "/admin/bulk-pricing", "/admin/logos", "/admin/profile", "/admin/products?visibility=hidden&category=1"];
    for (const url of adminPages) {
      const res = await call(url, { admin: true });
      assert.equal(res.status, 200, url);
      assert.doesNotMatch(res.text, /Something went wrong/, url);
    }
  });

  await test("database has no broken references", async () => {
    assert.equal((await db.execute("pragma foreign_key_check")).rows.length, 0);
  });

  await test("signing out revokes the session", async () => {
    assert.equal((await call("/api/auth/logout", { method: "POST", admin: true })).status, 200);
    assert.equal((await call("/api/orders", { admin: true })).status, 401);
  });

  await test("repeated sign-in attempts are throttled", async () => {
    let last;
    for (let i = 0; i < 9; i++) {
      last = await call("/api/auth/login", {
        method: "POST",
        body: { email: EMAIL, password: "guess" },
        headers: { "X-Forwarded-For": "203.0.113.9" },
      });
    }
    assert.equal(last.status, 429);
  });

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) console.log(`\nServer log:\n${serverLog.slice(-4000)}`);
}

try {
  await main();
} finally {
  db.close();
  server.kill();
  await new Promise((r) => server.once("exit", r));
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {}
}
process.exit(failed ? 1 : 0);
