"use client";

import { Table2 } from "lucide-react";
import { useState } from "react";
import { PRICE_NOTE, tierPrice, tierQuantity } from "@/lib/bulk-pricing";
import { lkrShort } from "@/lib/format";
import type { ProductView } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EnquiryButtons, useBulkTiers, useProductFabrics } from "./enquiry-buttons";
import { Modal } from "./modal";
import { discountPercent } from "./price";

const label = "mb-2 text-xs text-muted-foreground";
const choice = "min-w-12 sm:min-w-14 rounded-md border px-3 py-2 text-[13px] font-semibold";
const chosen = "border-black bg-black text-white";
const unchosen = "border-input hover:border-black";

/** Price, options and the WhatsApp enquiry buttons. */
export function PurchasePanel({ product }: { product: ProductView }) {
  const [sizeId, setSizeId] = useState<number | null>(null);
  const [color, setColor] = useState(product.colors.length === 1 ? product.colors[0] : "");

  const shopTiers = useBulkTiers();
  const fabrics = useProductFabrics(product);
  const [fabricName, setFabricName] = useState("");
  const [chartOpen, setChartOpen] = useState(false);
  const size = product.sizes.find((s) => s.id === sizeId);
  const fabric = fabrics.find((f) => f.name === fabricName);
  // Each fabric has its own bulk prices; products without fabrics use the shop-wide ones.
  const tiers = fabrics.length ? (fabric?.tiers ?? []) : shopTiers;
  const discounted = product.discountPrice !== null;

  return (
    <div>
      {fabrics.length > 0 && product.priceMax > 0 && (
        <p className="mb-3 text-2xl font-bold">{lkrShort(product.priceMin, product.priceMax)}</p>
      )}
      {fabrics.length > 0 ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-neutral-50 px-4 py-3">
          <div>
            <p className="text-sm font-bold">Wholesale pricing</p>
            <p className="text-xs text-muted-foreground">
              {fabric ? `Showing ${fabric.name} prices.` : "Pick a fabric to see its price per piece."}
            </p>
          </div>
          <button type="button" onClick={() => setChartOpen(true)} className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-black px-3 py-2 text-xs font-bold hover:bg-black hover:text-white">
            <Table2 className="size-3.5" />
            Price chart
          </button>
        </div>
      ) : tiers.length > 0 ? (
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
          <p className="text-2xl font-bold">{lkrShort(product.priceMin, product.priceMax)}</p>
          {discounted && (
            <>
              <s className="text-[13px] text-muted-foreground">
                <span className="sr-only">Original price </span>
                {lkrShort(product.price)}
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

      {fabrics.length > 0 && (
        <fieldset className="mt-4">
          <legend className={label}>Fabric{fabric && `: ${fabric.name}`}</legend>
          <div className="flex flex-wrap gap-2">
            {fabrics.map((option) => (
              <button key={option.name} type="button" aria-pressed={fabricName === option.name} onClick={() => { setFabricName(option.name); setChartOpen(true); }} className={cn(choice, fabricName === option.name ? chosen : unchosen)}>
                {option.name}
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
        <EnquiryButtons product={product} size={size?.size} color={color} fabric={fabric?.name} large />
      </div>

      {fabrics.length > 0 && (
        <Modal open={chartOpen} onOpenChange={setChartOpen} title="Bulk price chart" description={`${product.name} - price per piece by quantity.`}>
          <div className="mb-4 flex flex-wrap gap-2">
            {fabrics.map((option) => (
              <button key={option.name} type="button" aria-pressed={fabricName === option.name} onClick={() => setFabricName(option.name)} className={cn(choice, fabricName === option.name ? chosen : unchosen)}>
                {option.name}
              </button>
            ))}
          </div>
          {!fabric ? (
            <p className="text-sm text-muted-foreground">Choose a fabric above to see its prices.</p>
          ) : fabric.tiers.length === 0 ? (
            <p className="text-sm text-muted-foreground">Bulk prices for this fabric will be shared on request.</p>
          ) : (
            <>
              <table className="w-full overflow-hidden rounded-lg border text-sm">
                <thead className="bg-black text-left text-xs text-white uppercase">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Quantity</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Price per piece</th>
                  </tr>
                </thead>
                <tbody>
                  {fabric.tiers.map((tier) => (
                    <tr key={tier.minQty} className="border-t even:bg-neutral-50">
                      <td className="px-4 py-2.5 text-muted-foreground">{tierQuantity(tier)}</td>
                      <td className="px-4 py-2.5 text-right font-bold">{tierPrice(tier)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-muted-foreground">{PRICE_NOTE}</p>
            </>
          )}
          <button type="button" onClick={() => setChartOpen(false)} className="mt-5 w-full rounded-md bg-black py-3 text-sm font-bold text-white">
            {fabric ? "Continue with " + fabric.name : "Close"}
          </button>
        </Modal>
      )}
    </div>
  );
}
