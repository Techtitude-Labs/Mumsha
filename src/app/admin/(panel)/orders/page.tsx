import Link from "next/link";
import { OrderTable } from "@/components/admin/order-table";
import { field, outlineButton, PageTitle, Panel, primaryButton } from "@/components/admin/ui";
import { ORDER_STATUSES } from "@/lib/constants";
import { requireAdminPage } from "@/server/auth";
import { listOrders } from "@/server/orders";

export default async function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdminPage();
  const raw = await searchParams;
  const q = typeof raw.q === "string" ? raw.q : "";
  const status = typeof raw.status === "string" ? raw.status : "";
  const result = await listOrders({ q, status, page: Number(raw.page) || 1 });

  const pageHref = (page: number) =>
    `/admin/orders?${new URLSearchParams({ q, status, page: String(page) })}`;

  return (
    <>
      <PageTitle title={`Orders (${result.total})`} />
      <form className="mb-4 flex flex-wrap gap-2" role="search">
        <input key={`q-${q}`} name="q" defaultValue={q} placeholder="Order number or mobile number" aria-label="Search orders" className={`${field} mt-0 max-w-xs`} />
        <select key={`status-${status}`} name="status" defaultValue={status} aria-label="Order status" className={`${field} mt-0 w-auto capitalize`}>
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button type="submit" className={primaryButton}>Search</button>
        {(q || status) && <Link href="/admin/orders" className={outlineButton}>Clear</Link>}
      </form>
      <Panel>
        <OrderTable orders={result.items} />
      </Panel>
      {result.pageCount > 1 && (
        <nav className="mt-4 flex items-center justify-center gap-3 text-sm" aria-label="Pages">
          {result.page > 1 && <Link href={pageHref(result.page - 1)} className={outlineButton}>Previous</Link>}
          Page {result.page} of {result.pageCount}
          {result.page < result.pageCount && <Link href={pageHref(result.page + 1)} className={outlineButton}>Next</Link>}
        </nav>
      )}
    </>
  );
}
