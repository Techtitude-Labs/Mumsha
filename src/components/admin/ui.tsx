import type { OrderStatus, PaymentStatus } from "@/lib/constants";
import { PAYMENT_STATUS_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const field =
  "mt-1 w-full border border-input bg-white px-3 py-2 text-sm outline-brand disabled:bg-muted";
export const primaryButton =
  "inline-flex items-center justify-center gap-2 bg-brand px-4 py-2.5 text-sm font-semibold text-white uppercase hover:bg-brand-dark disabled:opacity-50";
export const outlineButton =
  "inline-flex items-center justify-center gap-2 border border-input bg-white px-4 py-2.5 text-sm font-semibold uppercase hover:border-black disabled:opacity-50";

/** Compact button for actions inside lists, tables and forms. */
export const smallButton =
  "inline-flex items-center justify-center gap-1.5 border border-input bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap uppercase hover:border-black disabled:pointer-events-none disabled:opacity-40";
export const dangerButton = cn(smallButton, "text-destructive hover:border-destructive hover:bg-destructive/5");

export function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-bold uppercase">{title}</h1>
      {children}
    </div>
  );
}

export function Panel({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("border bg-white p-4 sm:p-5", className)}>
      {title && <h2 className="mb-3 text-sm font-bold uppercase">{title}</h2>}
      {children}
    </section>
  );
}

const badge = "inline-block px-2 py-0.5 text-xs font-semibold capitalize";

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-amber-100 text-amber-900",
  confirmed: "bg-sky-100 text-sky-900",
  processing: "bg-indigo-100 text-indigo-900",
  shipped: "bg-violet-100 text-violet-900",
  delivered: "bg-green-100 text-green-900",
  cancelled: "bg-neutral-200 text-neutral-700",
};

export const StatusBadge = ({ status }: { status: OrderStatus }) => (
  <span className={cn(badge, STATUS_STYLE[status])}>{status}</span>
);

export const PaymentBadge = ({ status }: { status: PaymentStatus }) => (
  <span
    className={cn(
      badge,
      "normal-case",
      status === "paid" ? "bg-green-100 text-green-900" : "bg-neutral-100 text-neutral-800",
    )}
  >
    {PAYMENT_STATUS_LABELS[status]}
  </span>
);
