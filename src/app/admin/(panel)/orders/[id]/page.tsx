import { ArrowLeft, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActions } from "@/components/admin/order-actions";
import { PageTitle, Panel, PaymentBadge, StatusBadge, outlineButton, smallButton } from "@/components/admin/ui";
import { WhatsAppIcon } from "@/components/icons";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatDateTime, lkr } from "@/lib/format";
import { shopConfirmationMessage, whatsappLink } from "@/lib/whatsapp";
import { requireAdminPage } from "@/server/auth";
import { getOrderById } from "@/server/orders";
import { getSettings } from "@/server/settings";

export default async function OrderDetailPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdminPage();
  const id = Number((await params).id);
  const order = Number.isInteger(id) ? await getOrderById(id) : null;
  if (!order) notFound();
  const { shopName } = await getSettings();

  const chat = whatsappLink(
    order.customerWhatsapp || order.customerMobile,
    shopConfirmationMessage(shopName, { ...order, paymentMethod: order.payment.method }),
  );

  return (
    <>
      <Link href="/admin/orders" className={`${smallButton} mb-3`}>
        <ArrowLeft className="size-4" /> All orders
      </Link>
      <PageTitle title={order.orderNumber}>
        <div className="flex gap-2">
          <StatusBadge status={order.status} />
          <PaymentBadge status={order.payment.status} />
        </div>
      </PageTitle>

      <div className="grid gap-4 xl:grid-cols-[1fr_20rem]">
        <div className="space-y-4">
          <Panel title="Customer">
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="font-bold">{order.customerName}</p>
                <p>{order.customerMobile}</p>
                {order.customerWhatsapp && <p>WhatsApp: {order.customerWhatsapp}</p>}
              </div>
              <div>
                <p className="whitespace-pre-line">{order.address.line}</p>
                <p>{order.address.town}, {order.address.district} {order.address.postalCode}</p>
              </div>
            </div>
            {order.instructions && <p className="mt-3 border-l-4 border-amber-400 bg-amber-50 p-2 text-sm">{order.instructions}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={`tel:${order.customerMobile}`} className={outlineButton}>
                <Phone className="size-4" /> Call
              </a>
              {chat && (
                <a href={chat} target="_blank" rel="noopener noreferrer" className={outlineButton}>
                  <WhatsAppIcon className="size-4 text-[#128c4a]" /> Send confirmation on WhatsApp
                </a>
              )}
            </div>
          </Panel>

          <Panel title="Items">
            <ul className="divide-y text-sm">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2">
                  {item.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail
                    <img src={item.imageUrl} alt="" className="size-14 bg-muted object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{item.productName}</p>
                    <p className="text-muted-foreground">
                      Size {item.size}{item.color && `, ${item.color}`} · {item.quantity} × {lkr(item.unitPrice)}
                    </p>
                  </div>
                  <p className="font-semibold whitespace-nowrap">{lkr(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-2 space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{lkr(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Delivery fee</dt><dd>{lkr(order.deliveryFee)}</dd></div>
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{lkr(order.total)}</dd></div>
              <div className="flex justify-between text-muted-foreground"><dt>Payment method</dt><dd>{PAYMENT_METHOD_LABELS[order.payment.method]}</dd></div>
              <div className="flex justify-between text-muted-foreground"><dt>Placed</dt><dd>{formatDateTime(order.createdAt)}</dd></div>
              {order.payment.paidAt && (
                <div className="flex justify-between text-muted-foreground"><dt>Paid</dt><dd>{formatDateTime(order.payment.paidAt)}</dd></div>
              )}
            </dl>
          </Panel>
        </div>

        <OrderActions
          key={order.id}
          id={order.id}
          status={order.status}
          paymentStatus={order.payment.status}
          paymentReference={order.payment.reference}
          adminNote={order.adminNote}
        />
      </div>
    </>
  );
}
