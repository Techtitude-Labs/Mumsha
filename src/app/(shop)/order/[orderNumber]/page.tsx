import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WhatsAppIcon } from "@/components/icons";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/constants";
import { formatDateTime, lkr } from "@/lib/format";
import { customerOrderMessage, whatsappLink } from "@/lib/whatsapp";
import { getOrderForCustomer } from "@/server/orders";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Order Confirmation", robots: { index: false } };

export default async function OrderPage({ params, searchParams }: PageProps<"/order/[orderNumber]">) {
  const { orderNumber } = await params;
  const { token } = await searchParams;
  if (typeof token !== "string") notFound();
  const order = await getOrderForCustomer(orderNumber, token);
  if (!order) notFound();
  const settings = await getSettings();

  const chat = whatsappLink(
    settings.whatsappNumber,
    customerOrderMessage(settings.shopName, { ...order, paymentMethod: order.payment.method }),
  );
  const cancelled = order.status === "cancelled";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="text-center">
        {!cancelled && <CircleCheck className="mx-auto size-12 text-green-600" />}
        <h1 className="section-title mt-3">{cancelled ? "Order Cancelled" : "Thank you for your order"}</h1>
        <p className="mt-3 text-sm text-muted-foreground">Order number</p>
        <p className="text-2xl font-bold tracking-wider select-all">{order.orderNumber}</p>
        <p className="mt-1 text-xs text-muted-foreground">Placed {formatDateTime(order.createdAt)}</p>
        <p className="mt-3 text-sm">
          Status: <span className="font-bold capitalize">{order.status}</span>
        </p>
        {order.status === "pending" && (
          <p className="mt-1 text-sm">We will contact you on {order.customerMobile} to confirm. Save this page to check your order later.</p>
        )}
      </div>

      <section className="mt-8 border">
        <h2 className="border-b bg-muted px-4 py-2.5 text-sm font-bold uppercase">Order Summary</h2>
        <ul className="divide-y px-4">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3 text-sm">
              <div>
                <p className="font-semibold">{item.productName}</p>
                <p className="text-muted-foreground">
                  Size {item.size}
                  {item.color && `, ${item.color}`} · {item.quantity} × {lkr(item.unitPrice)}
                </p>
              </div>
              <p className="shrink-0 font-semibold">{lkr(item.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5 border-t px-4 py-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{lkr(order.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery fee</dt><dd>{order.deliveryFee === 0 ? "Free" : lkr(order.deliveryFee)}</dd></div>
          <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{lkr(order.total)}</dd></div>
        </dl>
      </section>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <section className="border p-4 text-sm">
          <h2 className="mb-2 font-bold uppercase">Delivery Details</h2>
          <p>{order.customerName}</p>
          <p>{order.customerMobile}</p>
          {order.customerWhatsapp && <p>WhatsApp: {order.customerWhatsapp}</p>}
          <p className="mt-2 whitespace-pre-line">{order.address.line}</p>
          <p>
            {order.address.town}, {order.address.district} {order.address.postalCode}
          </p>
          {order.instructions && <p className="mt-2 text-muted-foreground">“{order.instructions}”</p>}
        </section>
        <section className="border p-4 text-sm">
          <h2 className="mb-2 font-bold uppercase">Payment</h2>
          <p className="font-semibold">{PAYMENT_METHOD_LABELS[order.payment.method]}</p>
          <p>{PAYMENT_STATUS_LABELS[order.payment.status]}</p>
          {order.payment.method === "bank_transfer" && order.payment.status !== "paid" && !cancelled && (
            <>
              <p className="mt-2 whitespace-pre-line">{settings.bankDetails || "We will send our bank details on WhatsApp."}</p>
              <p className="mt-2 text-muted-foreground">Use {order.orderNumber} as the payment reference and send us the slip.</p>
            </>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {chat ? (
          <a href={chat} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 bg-[#25d366] px-4 py-3.5 text-sm font-bold text-black uppercase">
            <WhatsAppIcon className="size-5" /> Send order on WhatsApp
          </a>
        ) : (
          <p className="flex items-center justify-center border px-4 py-3 text-center text-sm">
            {settings.phone ? `Questions? Call ${settings.phone}` : "Keep your order number for any questions."}
          </p>
        )}
        <Link href="/shop" className="flex items-center justify-center border-2 border-black px-4 py-3 text-sm font-bold uppercase hover:bg-black hover:text-white">
          Return to Shop
        </Link>
      </div>
    </div>
  );
}
