import "server-only";
import { eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, withRetry } from "@/db";
import { admins } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/lib/password";
import { readSession, SESSION_COOKIE, SESSION_SECONDS, signSession } from "@/lib/session-token";
import { AppError } from "./errors";

function configuredAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  return email && passwordHash ? { email, passwordHash } : null;
}

/** The signed-in admin, or null. Checks the database, not only the cookie. */
export const getAdmin = cache(async () => {
  const store = await cookies();
  const session = await readSession(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const [admin] = await withRetry(() => db.select().from(admins).where(eq(admins.id, session.adminId)));
  if (!admin || admin.sessionVersion !== session.version) return null;
  // Changing ADMIN_EMAIL revokes the previous admin immediately.
  if (admin.email !== configuredAdmin()?.email) return null;
  return admin;
});

export async function requireAdminPage() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

type Admin = typeof admins.$inferSelect;

/** The password changed in the dashboard, unless `npm run admin:setup` has set a newer one since. */
function currentHash(admin: Admin | undefined, configuredHash: string) {
  return admin?.passwordHash && admin.passwordBase === configuredHash ? admin.passwordHash : configuredHash;
}

async function setSessionCookie(admin: Admin) {
  const store = await cookies();
  store.set(SESSION_COOKIE, await signSession({ adminId: admin.id, version: admin.sessionVersion }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function updateAdminName(id: number, name: string) {
  await db.update(admins).set({ name }).where(eq(admins.id, id));
}

/** Signs out every other session and keeps this one. */
export async function changePassword(admin: Admin, currentPassword: string, newPassword: string) {
  const configured = configuredAdmin();
  if (!configured || !(await verifyPassword(currentPassword, currentHash(admin, configured.passwordHash)))) {
    throw new AppError(422, "Your current password is not right");
  }
  const [updated] = await db
    .update(admins)
    .set({
      passwordHash: await hashPassword(newPassword),
      passwordBase: configured.passwordHash,
      sessionVersion: sql`${admins.sessionVersion} + 1`,
    })
    .where(eq(admins.id, admin.id))
    .returning();
  await setSessionCookie(updated);
}

export async function signIn(email: string, password: string): Promise<boolean> {
  const configured = configuredAdmin();
  if (!configured) {
    throw new Error("Admin sign-in is not configured. Run `npm run admin:setup`.");
  }
  // Always verify, so a wrong email takes as long as a wrong password.
  const [existing] = await db.select().from(admins).where(eq(admins.email, configured.email));
  const passwordOk = await verifyPassword(password, currentHash(existing, configured.passwordHash));
  if (!passwordOk || email !== configured.email) return false;

  const [admin] = await db
    .insert(admins)
    .values({ email, lastLoginAt: new Date() })
    .onConflictDoUpdate({
      target: admins.email,
      set: { lastLoginAt: new Date(), updatedAt: new Date() },
    })
    .returning();

  await setSessionCookie(admin);
  return true;
}

export async function signOut(): Promise<void> {
  const admin = await getAdmin();
  if (admin) {
    await db
      .update(admins)
      .set({ sessionVersion: sql`${admins.sessionVersion} + 1` })
      .where(eq(admins.id, admin.id));
  }
  (await cookies()).delete(SESSION_COOKIE);
}
