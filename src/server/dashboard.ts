import "server-only";
import { and, avg, count, eq, isNull, sql, sum } from "drizzle-orm";
import { db } from "@/db";
import { bulkRequests, categories, products, reviews } from "@/db/schema";
import { listActivity } from "./activity";
import { countBanners } from "./banners";
import { listBulkRequests } from "./bulk-requests";
import { listOrders } from "./orders";
import { listProductPageForAdmin } from "./products";
import { listReviewsForAdmin } from "./reviews";

/** Products customers ask about and review the most. */
async function productPerformance() {
  const [requested, rated, rows] = await Promise.all([
    db.select({ id: bulkRequests.productId, requests: count(), units: sum(bulkRequests.quantity) }).from(bulkRequests).groupBy(bulkRequests.productId),
    db.select({ id: reviews.productId, total: count(), average: avg(reviews.rating) }).from(reviews).where(eq(reviews.status, "approved")).groupBy(reviews.productId),
    db.select({ id: products.id, name: products.name, sold: products.soldCount }).from(products).where(isNull(products.archivedAt)),
  ]);
  const requests = new Map(requested.map((r) => [r.id, r]));
  const ratings = new Map(rated.map((r) => [r.id, r]));
  return rows
    .map((p) => ({
      ...p,
      requests: requests.get(p.id)?.requests ?? 0,
      units: Number(requests.get(p.id)?.units ?? 0),
      reviews: ratings.get(p.id)?.total ?? 0,
      average: Number(ratings.get(p.id)?.average ?? 0),
    }))
    .filter((p) => p.requests || p.reviews || p.sold)
    .sort((a, b) => b.requests - a.requests || b.units - a.units || b.reviews - a.reviews || b.sold - a.sold)
    .slice(0, 6);
}

export async function getDashboard() {
  const total = { total: count() };
  const [
    [productTotal],
    [activeProducts],
    [categoryTotal],
    [reviewTotal],
    [pendingReviews],
    [requestTotal],
    [pendingRequests],
    bannerTotal,
    recentRequests,
    latestReviews,
    recentProducts,
    performance,
    activity,
    orders,
  ] = await Promise.all([
    db.select(total).from(products).where(isNull(products.archivedAt)),
    db.select(total).from(products).where(and(isNull(products.archivedAt), eq(products.isActive, true))),
    db.select(total).from(categories),
    db.select(total).from(reviews),
    db.select(total).from(reviews).where(eq(reviews.status, "pending")),
    db.select(total).from(bulkRequests),
    // Anything not yet quoted, confirmed or turned down still needs work.
    db.select(total).from(bulkRequests).where(sql`${bulkRequests.status} in ('new', 'pending', 'contacted')`),
    countBanners(),
    listBulkRequests({ pageSize: 5 }),
    listReviewsForAdmin({ pageSize: 4 }),
    listProductPageForAdmin({}),
    productPerformance(),
    listActivity(8),
    listOrders({}),
  ]);

  return {
    totalProducts: productTotal.total,
    activeProducts: activeProducts.total,
    totalCategories: categoryTotal.total,
    totalReviews: reviewTotal.total,
    pendingReviews: pendingReviews.total,
    totalRequests: requestTotal.total,
    pendingRequests: pendingRequests.total,
    totalBanners: bannerTotal,
    recentRequests: recentRequests.items,
    latestReviews: latestReviews.items,
    recentProducts: recentProducts.items.slice(0, 5),
    performance,
    activity,
    recentOrders: orders.items.slice(0, 5),
  };
}
