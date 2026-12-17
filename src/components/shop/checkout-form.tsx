"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { DISTRICTS, type PaymentMethod } from "@/lib/constants";
import { deliveryFeeFor, type DeliveryRules } from "@/lib/delivery";
import { lkr } from "@/lib/format";
import { cartActions, useBuyNow, useCart, useHydrated } from "./cart-store";
import { useQuote } from "./use-quote";

const input =
  "mt-1 w-full border border-input bg-white px-3 py-2.5 text-base outline-brand aria-invalid:border-destructive";

// crypto.randomUUID() is missing on plain-http addresses, getRandomValues is not.
function newKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

type Errors = Record<string, string>;

function Field({
  name,
  label,
  errors,
  optional,
  children,
}: {
  name: string;
  label: string;
  errors: Errors;
  optional?: boolean;
  children: (props: { id: string; name: string; "aria-invalid": boolean; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const error = errors[`customer.${name}`];
  const errorId = `${name}-error`;
  return (
    <div>
      <label htmlFor={name} className="text-sm font-semibold">
        {label} {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
      </label>
      {children({ id: name, name, "aria-invalid": !!error, "aria-describedby": error ? errorId : undefined })}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function CheckoutForm({
  rules,
  bankDetails,
  buyNow,
}: {
  rules: DeliveryRules;
  bankDetails: string;
  buyNow: boolean;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const cartItems = useCart();
  const buyNowItems = useBuyNow();
  const items = buyNow ? buyNowItems : cartItems;
  const quote = useQuote(items);

  const [district, setDistrict] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);
  // The same attempt keeps the same key, so a retry cannot order twice.
  const attempt = useRef({ body: "", key: "" });

  if (!hydrated || placed) {
    return (
      <div className="flex justify-center py-20" role="status">
        <Loader2 className="size-8 animate-spin text-brand" />
        <span className="sr-only">{placed ? "Opening your order" : "Loading checkout"}</span>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="text-lg font-semibold uppercase">There is nothing to check out</p>
        <Link href="/shop" className="mt-5 inline-block bg-brand px-6 py-3 text-sm font-semibold text-white uppercase">
          Go to the shop
        </Link>
      </div>
    );
  }

  const ready = !quote.loading && !quote.error && quote.lines.length > 0 && !quote.hasProblem;
  const delivery = deliveryFeeFor(rules, quote.subtotal, district || undefined);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || submitting) return;
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "");
    const order = {
      customer: Object.fromEntries(
        ["fullName", "mobile", "whatsapp", "address", "town", "district", "postalCode", "instructions"].map(
          (name) => [name, field(name).trim()],
        ),
      ),
      paymentMethod: payment,
      items,
    };
    const body = JSON.stringify(order);
    if (attempt.current.body !== body) attempt.current = { body, key: newKey() };

    setSubmitting(true);
    setErrors({});
    setMessage("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...order, idempotencyKey: attempt.current.key }),
      });
      const result = await response.json();
      if (!response.ok) {
        setErrors(result.fields ?? {});
        setMessage(result.fields ? "Please check the highlighted fields." : result.error);
        if (response.status === 409) quote.retry();
        setSubmitting(false);
        return;
      }
      setPlaced(true);
      if (buyNow) cartActions.clearBuyNow();
      else cartActions.clear();
      router.replace(`/order/${result.orderNumber}?token=${result.accessToken}`);
    } catch {
      setMessage("We could not reach the shop. Check your connection and press Place Order again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-8">
        <fieldset>
          <legend className="mb-3 text-lg font-bold uppercase">Your Details</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field name="fullName" label="Full name" errors={errors}>
                {(p) => <input {...p} required minLength={2} maxLength={100} autoComplete="name" className={input} />}
              </Field>
            </div>
            <Field name="mobile" label="Mobile number" errors={errors}>
              {(p) => <input {...p} required type="tel" inputMode="tel" maxLength={20} autoComplete="tel" placeholder="077 123 4567" className={input} />}
            </Field>
            <Field name="whatsapp" label="WhatsApp number" optional errors={errors}>
              {(p) => <input {...p} type="tel" inputMode="tel" maxLength={20} placeholder="If different" className={input} />}
            </Field>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-lg font-bold uppercase">Delivery Address</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field name="address" label="Delivery address" errors={errors}>
                {(p) => <textarea {...p} required minLength={5} maxLength={250} rows={2} autoComplete="street-address" placeholder="House number, street, landmark" className={input} />}
              </Field>
            </div>
            <Field name="town" label="Village / Town" errors={errors}>
              {(p) => <input {...p} required minLength={2} maxLength={80} autoComplete="address-level2" className={input} />}
            </Field>
            <Field name="district" label="District" errors={errors}>
              {(p) => (
                <select {...p} required value={district} onChange={(e) => setDistrict(e.target.value)} className={`${input} h-[2.875rem]`}>
                  <option value="">Choose your district</option>
                  {DISTRICTS.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field name="postalCode" label="Postal code" optional errors={errors}>
              {(p) => <input {...p} inputMode="numeric" pattern="\d{5}" maxLength={5} autoComplete="postal-code" className={input} />}
            </Field>
            <div className="sm:col-span-2">
              <Field name="instructions" label="Additional instructions" optional errors={errors}>
                {(p) => <textarea {...p} maxLength={500} rows={3} placeholder="Name and number to print, best time to call…" className={input} />}
              </Field>
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 text-lg font-bold uppercase">Payment</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["cod", "Cash on Delivery", "Pay when your parcel arrives."],
                ["bank_transfer", "Bank Transfer", "Pay into our account, then send the slip."],
              ] as const
            ).map(([value, title, hint]) => (
              <label key={value} className="flex cursor-pointer gap-3 border border-input p-4 has-checked:border-brand has-checked:bg-brand/5">
                <input type="radio" name="payment" value={value} checked={payment === value} onChange={() => setPayment(value)} className="mt-1 accent-brand" />
                <span>
                  <span className="block text-sm font-bold uppercase">{title}</span>
                  <span className="text-sm text-muted-foreground">{hint}</span>
                </span>
              </label>
            ))}
          </div>
          {payment === "bank_transfer" && (
            <p className="mt-3 border-l-4 border-brand bg-muted p-3 text-sm whitespace-pre-line">
              {bankDetails || "We will send our bank account details on WhatsApp after you place the order."}
            </p>
          )}
        </fieldset>
      </div>

      <aside className="h-fit border bg-muted/50 p-5 lg:sticky lg:top-20">
        <h2 className="mb-3 text-lg font-bold uppercase">Your Order</h2>
        {quote.error ? (
          <p role="alert" className="text-sm text-destructive">
            {quote.error}{" "}
            <button type="button" onClick={quote.retry} className="ml-1 border border-current px-3 py-1 text-xs font-semibold uppercase">Try again</button>
          </p>
        ) : quote.loading ? (
          <Loader2 className="mx-auto my-4 size-6 animate-spin text-brand" />
        ) : (
          <ul className="divide-y text-sm">
            {quote.lines.map((line) => (
              <li key={`${line.sizeId}:${line.color}`} className="py-2">
                <div className="flex justify-between gap-3">
                  <span className="font-semibold">{line.name}</span>
                  <span className="shrink-0">{lkr(line.lineTotal)}</span>
                </div>
                <span className="text-muted-foreground">
                  Size {line.size}
                  {line.color && `, ${line.color}`} × {line.quantity}
                </span>
                {line.problem && <p className="font-semibold text-destructive">{line.problem}</p>}
              </li>
            ))}
          </ul>
        )}
        <dl className="mt-3 space-y-2 border-t pt-3 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{lkr(quote.subtotal)}</dd></div>
          <div className="flex justify-between">
            <dt>Delivery fee</dt>
            <dd>{delivery === 0 ? "Free" : lkr(delivery)}</dd>
          </div>
          <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total</dt><dd>{lkr(quote.subtotal + delivery)}</dd></div>
        </dl>
        {quote.hasProblem && (
          <Link href={buyNow ? "/shop" : "/cart"} className="mt-3 block border border-black py-2.5 text-center text-sm font-semibold uppercase hover:bg-black hover:text-white">
            {buyNow ? "Choose another jersey" : "Fix your cart"}
          </Link>
        )}
        {message && (
          <p role="alert" className="mt-3 text-sm font-semibold text-destructive">
            {message}
          </p>
        )}
        <button type="submit" disabled={!ready || submitting} className="mt-4 flex w-full items-center justify-center gap-2 bg-brand px-4 py-3.5 text-sm font-bold text-white uppercase hover:bg-brand-dark disabled:opacity-50">
          {submitting && <Loader2 className="size-4 animate-spin" />}
          {submitting ? "Placing order" : "Place Order"}
        </button>
        <p className="mt-2 text-center text-xs text-muted-foreground">No account needed.</p>
      </aside>
    </form>
  );
}
