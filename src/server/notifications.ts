import "server-only";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { bulkRequests, reviews } from "@/db/schema";

/** Things waiting for the admin: unhandled new bulk requests and reviews to approve. */
export async function getNotifications() {
  const [[bulk], [review]] = await Promise.all([
    db.select({ total: count() }).from(bulkRequests).where(eq(bulkRequests.status, "new")),
    db.select({ total: count() }).from(reviews).where(eq(reviews.status, "pending")),
  ]);
  return { newRequests: bulk.total, pendingReviews: review.total };
}
