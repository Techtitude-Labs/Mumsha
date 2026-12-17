import "server-only";
import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { AppError } from "./errors";

/** Fixed-window limiter stored in the database, so it works across server instances. */
export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const now = Math.floor(Date.now() / 1000);
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, resetAt: now + windowSeconds })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.resetAt} <= ${now} then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${rateLimits.resetAt} <= ${now} then ${now + windowSeconds} else ${rateLimits.resetAt} end`,
      },
    })
    .returning();

  if (Math.random() < 0.02) {
    await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));
  }
  if (row.count > limit) {
    const minutes = Math.max(1, Math.ceil((row.resetAt - now) / 60));
    throw new AppError(429, `Too many attempts. Please try again in ${minutes} minute(s).`);
  }
}
