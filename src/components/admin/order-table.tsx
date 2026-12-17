import Link from "next/link";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatDateTime, lkr } from "@/lib/format";
import type { listOrders } from "@/server/orders";
import { PaymentBadge, StatusBadge } from "./ui";

type Row = Awaited<ReturnType<typeof listOrders>>["items"][number];

export function OrderTable({ orders }: { orders: Row[] }) {
  if (orders.length === 0) return <p className="text-sm text-muted-foreground">No orders found.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[46rem] text-left text-sm">
        <thead>
          <tr className="text-xs uppercase">
            {["Order", "Customer", "Total", "Payment", "Status", "Placed"].map((h) => (
              <th key={h} className="px-2 py-2">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className="border-t align-top">
              <td className="px-2 py-2.5">
                <Link href={`/admin/orders/${order.id}`} className="font-bold text-brand hover:underline">
                  {order.orderNumber}
                </Link>
              </td>
              <td className="px-2 py-2.5">
                {order.customerName}
                <span className="block text-xs text-muted-foreground">
                  {order.customerMobile} · {order.address?.district}
                </span>
              </td>
              <td className="px-2 py-2.5 whitespace-nowrap">{lkr(order.total)}</td>
              <td className="px-2 py-2.5">
                {order.payment && (
                  <>
                    <PaymentBadge status={order.payment.status} />
                    <span className="block text-xs text-muted-foreground">{PAYMENT_METHOD_LABELS[order.payment.method]}</span>
                  </>
                )}
              </td>
              <td className="px-2 py-2.5"><StatusBadge status={order.status} /></td>
              <td className="px-2 py-2.5 text-xs whitespace-nowrap">{formatDateTime(order.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
