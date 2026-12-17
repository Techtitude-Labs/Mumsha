import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-nav";
import { requireAdminPage } from "@/server/auth";
import { getNotifications } from "@/server/notifications";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdminPage();
  const [{ shopName, logoUrl }, counts] = await Promise.all([getSettings(), getNotifications()]);
  return (
    <AdminShell shopName={shopName} logoUrl={logoUrl} email={admin.email} name={admin.name} counts={counts}>
      {children}
    </AdminShell>
  );
}
