import "server-only";
import { desc, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { activityLogs } from "@/db/schema";

/** Records what an admin did. A failure here must never undo or hide the change itself. */
export async function logActivity(admin: { id: number; email: string }, summary: string) {
  try {
    await db.insert(activityLogs).values({ adminId: admin.id, adminEmail: admin.email, summary: summary.slice(0, 200) });
    // Now and then, drop entries older than a year.
    if (Math.random() < 0.02) await db.delete(activityLogs).where(lt(activityLogs.createdAt, sql`(unixepoch() - 31536000)`));
  } catch (error) {
    console.error("Could not record activity", error);
  }
}

export const listActivity = (limit = 10) =>
  db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt), desc(activityLogs.id)).limit(limit);
