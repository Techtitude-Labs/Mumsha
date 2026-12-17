import Link from "next/link";
import { BulkBadge, Empty, Pagination, param } from "@/components/admin/list";
import { PageTitle, Panel, field, outlineButton, smallButton } from "@/components/admin/ui";
import { BULK_STATUSES } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireAdminPage } from "@/server/auth";
import { listBulkRequests } from "@/server/bulk-requests";

export default async function BulkRequestsPage({ searchParams }: PageProps<"/admin/bulk-requests">) {
  await requireAdminPage();
  const query = await searchParams;
  const status = BULK_STATUSES.find((s) => s === param(query, "status"));
  const q = param(query, "q");
  const from = param(query, "from");
  const to = param(query, "to");
  const result = await listBulkRequests({ status, q, from, to, page: Number(param(query, "page")) || 1 });
  const control = cn(field, "mt-0 w-auto max-w-full");

  return (
    <>
      <PageTitle title="Bulk order requests" />
      <form key={JSON.stringify(query)} role="search" className="mb-4 flex flex-wrap items-end gap-2">
        <input name="q" defaultValue={q} placeholder="Search name, email, phone, product" aria-label="Search requests" className={cn(control, "min-w-64")} />
        <select name="status" defaultValue={status ?? ""} aria-label="Status" className={cn(control, "capitalize")}>
          <option value="">Any status</option>
          {BULK_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <label className="text-xs font-semibold">
          From
          <input type="date" name="from" defaultValue={from} className={`${field} block`} />
        </label>
        <label className="text-xs font-semibold">
          To
          <input type="date" name="to" defaultValue={to} className={`${field} block`} />
        </label>
        <button type="submit" className={outlineButton}>Filter</button>
        <Link href="/admin/bulk-requests" className={outlineButton}>Clear</Link>
      </form>
      <Panel>
        {result.items.length === 0 ? (
          <Empty>No requests found.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="block w-full text-left text-sm md:table md:min-w-[48rem]">
              <thead className="hidden md:table-header-group">
                <tr className="text-xs uppercase">
                  {["Customer", "Product", "Quantity", "Status", "Submitted", ""].map((h, i) => (
                    <th key={i} className="px-2 py-2">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="block md:table-row-group">
                {result.items.map((request) => (
                  <tr key={request.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t py-3 align-top md:table-row md:py-0">
                    <td className="w-full px-2 py-1 md:table-cell md:w-auto md:py-2.5">
                      <span className="font-semibold">{request.customerName}</span>
                      <span className="block text-xs text-muted-foreground">{request.organisation || request.email}</span>
                      <span className="block text-xs text-muted-foreground">{request.phone}</span>
                    </td>
                    <td className="px-2 py-1 md:table-cell md:py-2.5">{request.productName}</td>
                    <td className="px-2 py-1 md:table-cell md:py-2.5"><span className="md:hidden">Qty</span> {request.quantity}</td>
                    <td className="px-2 py-1 md:table-cell md:py-2.5"><BulkBadge status={request.status} /></td>
                    <td className="px-2 py-1 text-xs whitespace-nowrap md:table-cell md:py-2.5">{formatDateTime(request.createdAt)}</td>
                    <td className="ml-auto px-2 py-1 md:table-cell md:py-2.5">
                      <Link href={`/admin/bulk-requests/${request.id}`} className={smallButton}>View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Pagination path="/admin/bulk-requests" query={query} {...result} />
    </>
  );
}
