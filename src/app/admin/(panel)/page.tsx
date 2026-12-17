import { Plus } from "lucide-react";
import Link from "next/link";
import { BulkBadge, Empty, Rating, ReviewBadge } from "@/components/admin/list";
import { OrderTable } from "@/components/admin/order-table";
import { PageTitle, Panel, outlineButton, primaryButton, smallButton } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/format";
import { requireAdminPage } from "@/server/auth";
import { getDashboard } from "@/server/dashboard";

const row = "flex flex-wrap items-center justify-between gap-2 py-2 text-sm";
const more = `${smallButton} mt-3`;

// Every admin page checks the session itself: layouts do not re-run on client navigation.
export default async function DashboardPage() {
  await requireAdminPage();
  const data = await getDashboard();

  const stats = [
    { label: "Total products", value: data.totalProducts, href: "/admin/products" },
    { label: "Active products", value: data.activeProducts, href: "/admin/products?visibility=visible" },
    { label: "Total categories", value: data.totalCategories, href: "/admin/categories" },
    { label: "Customer reviews", value: data.totalReviews, href: "/admin/reviews" },
    { label: "Reviews to approve", value: data.pendingReviews, href: "/admin/reviews?status=pending", warn: data.pendingReviews > 0 },
    { label: "Bulk order requests", value: data.totalRequests, href: "/admin/bulk-requests" },
    { label: "Open bulk requests", value: data.pendingRequests, href: "/admin/bulk-requests", warn: data.pendingRequests > 0, hint: "New, pending or contacted" },
    { label: "Website banners", value: data.totalBanners, href: "/admin/banners" },
  ];

  return (
    <>
      <PageTitle title="Dashboard">
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/products/new" className={primaryButton}><Plus className="size-4" /> Add product</Link>
          <Link href="/admin/banners" className={outlineButton}>Banners</Link>
          <Link href="/admin/categories" className={outlineButton}>Categories</Link>
          <Link href="/admin/bulk-requests?status=new" className={outlineButton}>New requests</Link>
        </div>
      </PageTitle>

      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((stat) => (
          <li key={stat.label} className="border border-t-4 border-t-brand bg-white">
            <Link href={stat.href} className="block h-full p-4 hover:bg-muted/50">
              <p className="text-xs font-semibold text-muted-foreground uppercase">{stat.label}</p>
              <p className={`mt-1 text-2xl font-bold ${stat.warn ? "text-brand" : ""}`}>{stat.value}</p>
              {stat.hint && <p className="text-xs text-muted-foreground">{stat.hint}</p>}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <Panel title="Recent bulk order requests">
          {data.recentRequests.length === 0 ? (
            <Empty>No requests yet.</Empty>
          ) : (
            <ul className="divide-y">
              {data.recentRequests.map((request) => (
                <li key={request.id} className={row}>
                  <Link href={`/admin/bulk-requests/${request.id}`} className="min-w-0 flex-1 hover:underline">
                    <span className="font-semibold">{request.customerName}</span>
                    <span className="block truncate text-xs text-muted-foreground">{request.quantity} × {request.productName}</span>
                  </Link>
                  <BulkBadge status={request.status} />
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/bulk-requests" className={more}>All requests</Link>
        </Panel>

        <Panel title="Latest customer reviews">
          {data.latestReviews.length === 0 ? (
            <Empty>No reviews yet.</Empty>
          ) : (
            <ul className="divide-y">
              {data.latestReviews.map((review) => (
                <li key={review.id} className={row}>
                  <span className="min-w-0 flex-1">
                    <Rating value={review.rating} /> <span className="font-semibold">{review.customerName}</span>
                    <span className="block truncate text-xs text-muted-foreground">{review.comment}</span>
                  </span>
                  <ReviewBadge status={review.status} />
                </li>
              ))}
            </ul>
          )}
          <Link href="/admin/reviews" className={more}>All reviews</Link>
        </Panel>

        <Panel title="Recently added products">
          {data.recentProducts.length === 0 ? (
            <Empty>No products yet.</Empty>
          ) : (
            <ul className="divide-y">
              {data.recentProducts.map((product) => (
                <li key={product.id} className={row}>
                  <Link href={`/admin/products/${product.id}`} className="font-semibold hover:underline">{product.name}</Link>
                  <span className="text-xs text-muted-foreground">{formatDateTime(product.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Product performance">
          {data.performance.length === 0 ? (
            <Empty>Figures appear once customers send bulk requests or reviews.</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[26rem] text-left text-sm">
                <thead>
                  <tr className="text-xs uppercase">
                    {["Product", "Requests", "Units asked", "Rating", "Sold"].map((h) => (
                      <th key={h} className="py-1 pr-2">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.performance.map((p) => (
                    <tr key={p.id} className="border-t">
                      <td className="py-2 pr-2"><Link href={`/admin/products/${p.id}`} className="hover:underline">{p.name}</Link></td>
                      <td className="pr-2">{p.requests}</td>
                      <td className="pr-2">{p.units}</td>
                      <td className="pr-2 whitespace-nowrap">{p.reviews ? `${p.average.toFixed(1)} (${p.reviews})` : "—"}</td>
                      <td>{p.sold}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Recent admin activity">
          {data.activity.length === 0 ? (
            <Empty>Nothing recorded yet.</Empty>
          ) : (
            <ul className="divide-y">
              {data.activity.map((entry) => (
                <li key={entry.id} className={row}>
                  <span>{entry.summary}</span>
                  <span className="text-xs text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {data.recentOrders.length > 0 && (
        <Panel title="Recent orders" className="mt-4">
          <OrderTable orders={data.recentOrders} />
        </Panel>
      )}
    </>
  );
}
