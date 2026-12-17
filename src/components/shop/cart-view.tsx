"use client";

import { Loader2, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { MAX_QUANTITY_PER_LINE } from "@/lib/constants";
import { deliveryFeeFor, type DeliveryRules } from "@/lib/delivery";
import { lkr } from "@/lib/format";
import { cartActions, itemKey, useCart, useHydrated } from "./cart-store";
import { ProductImage } from "./product-image";
import { QuantityStepper } from "./quantity-stepper";
import { useQuote } from "./use-quote";

export function CartView({ rules }: { rules: DeliveryRules }) {
  const hydrated = useHydrated();
  const items = useCart();
  const quote = useQuote(items);

  if (!hydrated) return <Spinner />;
  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <ShoppingBag className="mx-auto size-10 text-muted-foreground" />
        <p className="mt-3 text-lg font-semibold uppercase">Your cart is empty</p>
        <Link href="/shop" className="mt-5 inline-block bg-brand px-6 py-3 text-sm font-semibold text-white uppercase">
          Continue Shopping
        </Link>
      </div>
    );
  }
  if (quote.error) {
    return (
      <div className="py-12 text-center">
        <p role="alert">{quote.error}</p>
        <button type="button" onClick={quote.retry} className="mt-4 border border-black px-5 py-2 text-sm font-semibold uppercase">
          Try again
        </button>
      </div>
    );
  }
  if (quote.lines.length === 0) return <Spinner />;

  const delivery = deliveryFeeFor(rules, quote.subtotal);
  // Keep showing the previous quote while a new one loads, minus removed lines.
  const keys = new Set(items.map(itemKey));
  const lines = quote.lines.filter((line) => keys.has(itemKey(line)));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <ul className="divide-y border-y">
        {lines.map((line, index) => {
          const key = itemKey(line);
          return (
            <li key={key} className="flex gap-4 py-4">
              <div className="relative aspect-[167/175] w-24 shrink-0 self-start overflow-hidden bg-muted sm:w-32">
                <ProductImage src={line.image} alt={line.name} sizes="130px" priority={index === 0} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-bold uppercase">
                      {line.slug ? <Link href={`/product/${line.slug}`}>{line.name}</Link> : line.name}
                    </h2>
                    {line.color && <p className="text-xs text-muted-foreground">Colour: {line.color}</p>}
                    {line.unitPrice > 0 && <p className="mt-1 text-xs text-muted-foreground">{lkr(line.unitPrice)} each</p>}
                  </div>
                  <button type="button" onClick={() => cartActions.remove(key)} className="p-1 text-muted-foreground hover:text-destructive" aria-label={`Remove ${line.name}`}>
                    <Trash2 className="size-4" />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {line.sizes.length > 0 && (
                    <label className="flex items-center gap-2 text-sm">
                      Size
                      <select
                        value={line.sizeId}
                        onChange={(event) => cartActions.changeSize(key, Number(event.target.value))}
                        className="h-10 border border-input bg-white px-2"
                      >
                        {!line.sizes.some((s) => s.id === line.sizeId) && <option value={line.sizeId}>Choose…</option>}
                        {line.sizes.map((size) => (
                          <option key={size.id} value={size.id}>
                            {size.size}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <QuantityStepper
                    value={line.quantity}
                    max={MAX_QUANTITY_PER_LINE}
                    onChange={(quantity) => cartActions.setQuantity(key, quantity)}
                    label={`Quantity of ${line.name}`}
                  />
                  <p className="ml-auto text-sm font-bold">{lkr(line.lineTotal)}</p>
                </div>
                {line.problem && (
                  <p role="alert" className="mt-2 text-sm font-semibold text-destructive">
                    {line.problem}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <aside className="h-fit border bg-muted/50 p-5">
        <h2 className="mb-3 text-lg font-bold uppercase">Order Summary</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{lkr(quote.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd>{delivery === 0 ? "Free" : lkr(delivery)}</dd></div>
          <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total</dt><dd>{lkr(quote.subtotal + delivery)}</dd></div>
        </dl>
        {rules.localDistrict && delivery > 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            Delivery within {rules.localDistrict} district is {lkr(rules.localDeliveryFee)}.
          </p>
        )}
        {rules.freeDeliveryThreshold > quote.subtotal && (
          <p className="mt-1 text-xs text-muted-foreground">Free delivery on orders over {lkr(rules.freeDeliveryThreshold)}.</p>
        )}
        {quote.hasProblem || quote.loading ? (
          <p className="mt-4 flex items-center justify-center gap-2 bg-muted px-4 py-3 text-sm font-semibold text-muted-foreground uppercase">
            {quote.loading ? <><Loader2 className="size-4 animate-spin" /> Updating</> : "Fix the items above"}
          </p>
        ) : (
          <Link href="/checkout" className="mt-4 block bg-brand px-4 py-3 text-center text-sm font-bold text-white uppercase hover:bg-brand-dark">
            Proceed to Checkout
          </Link>
        )}
        <Link href="/shop" className="mt-2 block border border-black px-4 py-3 text-center text-sm font-bold uppercase hover:bg-black hover:text-white">
          Continue Shopping
        </Link>
      </aside>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex justify-center py-20" role="status">
      <Loader2 className="size-8 animate-spin text-brand" />
      <span className="sr-only">Loading your cart</span>
    </div>
  );
}
