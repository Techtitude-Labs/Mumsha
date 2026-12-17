"use client";

import { useState } from "react";
import { PRICE_NOTE, tierPrice, tierQuantity } from "@/lib/bulk-pricing";
import { lkrShort } from "@/lib/format";
import type { ProductView } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EnquiryButtons, useBulkTiers } from "./enquiry-buttons";
import { discountPercent } from "./price";

const label = "mb-2 text-xs text-muted-foreground";
const choice = "min-w-14 rounded-md border px-3 py-2 text-[13px] font-semibold";
const chosen = "border-black bg-black text-white";
const unchosen = "border-input hover:border-black";

/** Price, options and the WhatsApp enquiry buttons. */
export function PurchasePanel({ product }: { product: ProductView }) {
  const [sizeId, setSizeId] = useState<number | null>(null);
  const [color, setColor] = useState(product.colors.length === 1 ? product.colors[0] : "");

  const tiers = useBulkTiers();
  const size = product.sizes.find((s) => s.id === sizeId);
  const discounted = product.discountPrice !== null;

  return (
    <div>
      {tiers.length > 0 ? (
        <div className="border-b pb-4">
          <table className="w-full text-sm">
            <caption className="mb-1 text-left font-bold">Bulk price per piece</caption>
            <tbody>
              {tiers.map((tier) => (
                <tr key={tier.minQty} className="border-t">
                  <th scope="row" className="py-1.5 text-left font-normal text-muted-foreground">{tierQuantity(tier)}</th>
                  <td className="py-1.5 text-right font-semibold">{tierPrice(tier)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1 text-xs text-muted-foreground">{PRICE_NOTE}</p>
        </div>
      ) : product.priceMax > 0 && (
        <div className="flex flex-wrap items-baseline gap-x-3 border-b pb-4">
          <p className="text-2xl font-bold">{size ? lkrShort(size.price) : lkrShort(product.priceMin, product.priceMax)}</p>
          {discounted && (
            <>
              <s className="text-[13px] text-muted-foreground">
                <span className="sr-only">Original price </span>
                {size ? lkrShort(size.originalPrice) : lkrShort(product.originalMin, product.originalMax)}
              </s>
              <span className="text-[13px] font-bold text-brand">-{discountPercent(product)}%</span>
            </>
          )}
        </div>
      )}

      {product.colors.length > 0 && (
        <fieldset className="mt-4">
          <legend className={label}>Colour{color && `: ${color}`}</legend>
          <div className="flex flex-wrap gap-2">
            {product.colors.map((option) => (
              <button key={option} type="button" aria-pressed={color === option} onClick={() => setColor(option)} className={cn(choice, color === option ? chosen : unchosen)}>
                {option}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="mt-4">
        <legend className={label}>Size</legend>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((option) => (
            <button key={option.id} type="button" aria-pressed={sizeId === option.id} onClick={() => setSizeId(option.id)} className={cn(choice, sizeId === option.id ? chosen : unchosen)}>
              {option.size}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="mt-2 text-xs font-medium">
        <span className="text-green-700">Made to order</span>
      </p>

      <div className="mt-5">
        <EnquiryButtons product={product} size={size?.size} color={color} large />
      </div>
    </div>
  );
}
