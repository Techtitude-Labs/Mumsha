"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { WhatsAppIcon } from "@/components/icons";
import { PRICE_NOTE, tierFor, tierPrice, type BulkTier, type FabricPricing } from "@/lib/bulk-pricing";
import { lkrShort } from "@/lib/format";
import type { ProductView } from "@/lib/types";
import { cn } from "@/lib/utils";
import { honeypotProps, input, sendForm, submitButton } from "./forms";

const label = "block text-sm font-semibold";

export function BulkRequestForm({
  product,
  tiers: shopTiers,
  fabrics,
  color,
  fabric: initialFabric,
  whatsappHref,
}: {
  product: ProductView;
  /** Shop-wide price ranges, used when the product has no fabrics. */
  tiers: BulkTier[];
  /** The fabrics this product comes in, each with its own price ranges. */
  fabrics: FabricPricing[];
  color?: string;
  fabric?: string;
  /** A prefilled WhatsApp message offered after sending, or null without a shop number. */
  whatsappHref: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [quantity, setQuantity] = useState("");
  const [fabricName, setFabricName] = useState(fabrics.some((f) => f.name === initialFabric) ? (initialFabric ?? "") : "");
  const fabric = fabrics.find((f) => f.name === fabricName);
  // Each fabric has its own prices; products without fabrics use the shop-wide ones.
  const tiers = fabrics.length ? (fabric?.tiers ?? []) : shopTiers;

  const sizeTotal = Object.values(sizes).reduce((sum, v) => sum + (Number(v) || 0), 0);

  const pieces = Number(quantity || sizeTotal);
  const tier = tierFor(tiers, pieces);
  const smallest = tiers[0]?.minQty ?? 0;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (fabrics.length && !fabric) {
      setError("Please choose a fabric");
      return;
    }
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "");
    setBusy(true);
    setError("");
    try {
      await sendForm("/api/bulk-requests", {
        productId: product.id,
        customerName: value("customerName"),
        organisation: value("organisation"),
        email: value("email").trim(),
        phone: value("phone"),
        quantity: pieces,
        fabric: fabric?.name ?? "",
        sizes: product.sizes.flatMap((s) => (Number(sizes[s.size]) > 0 ? [{ size: s.size, quantity: Number(sizes[s.size]) }] : [])),
        colors: value("colors"),
        customisation: value("customisation"),
        message: value("message"),
        website: value("website"),
      });
      setSent(true);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not send. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="space-y-3 text-sm">
        <p className="font-semibold">Thank you. Your bulk order request has been sent.</p>
        <p className="text-muted-foreground">We will contact you with pricing and availability.</p>
        {whatsappHref && (
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center justify-center gap-2 bg-[#25d366] font-bold text-black">
            <WhatsAppIcon className="size-5" /> Also message us on WhatsApp
          </a>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>
          Your name
          <input name="customerName" required minLength={2} maxLength={100} autoComplete="name" className={input} />
        </label>
        <label className={label}>
          Business or team (optional)
          <input name="organisation" maxLength={100} autoComplete="organization" className={input} />
        </label>
        <label className={label}>
          Email
          <input name="email" type="email" required maxLength={150} autoComplete="email" className={input} />
        </label>
        <label className={label}>
          WhatsApp or phone number
          <input name="phone" type="tel" required maxLength={25} autoComplete="tel" placeholder="077 123 4567" className={input} />
        </label>
      </div>

      {fabrics.length > 0 && (
        <fieldset>
          <legend className="text-sm font-semibold">Fabric</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {fabrics.map((option) => (
              <button
                key={option.name}
                type="button"
                aria-pressed={fabricName === option.name}
                onClick={() => setFabricName(option.name)}
                className={cn("min-h-10 border px-4 text-sm font-semibold", fabricName === option.name ? "border-black bg-black text-white" : "border-input bg-white hover:border-black")}
              >
                {option.name}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {product.sizes.length > 0 && (
        <fieldset>
          <legend className="text-sm font-semibold">How many of each size (optional)</legend>
          <div className="mt-1 grid grid-cols-4 gap-2 sm:grid-cols-6">
            {product.sizes.map((s) => (
              <label key={s.id} className="text-center text-xs font-semibold">
                {s.size}
                <input type="number" min={0} max={100000} inputMode="numeric" value={sizes[s.size] ?? ""} onChange={(e) => setSizes((all) => ({ ...all, [s.size]: e.target.value }))} className={`${input} px-2 text-center`} />
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}>
          Total quantity
          <input type="number" required={sizeTotal === 0} min={Math.max(1, sizeTotal)} max={100000} inputMode="numeric" value={quantity} placeholder={sizeTotal ? String(sizeTotal) : ""} onChange={(e) => setQuantity(e.target.value)} className={input} />
        </label>
        <label className={label}>
          Colour preferences
          <input name="colors" maxLength={200} defaultValue={color ?? ""} placeholder={product.colors.join(", ")} className={input} />
        </label>
      </div>
      {(tiers.length > 0 || fabrics.length > 0) && (
        <div aria-live="polite" className="border bg-muted/50 px-3 py-2 text-sm">
          {fabrics.length > 0 && !fabric ? (
            "Choose a fabric to see the price guide."
          ) : !pieces ? (
            "Enter a quantity to see the price guide."
          ) : tier ? (
            <>
              Price guide for {pieces} pieces{fabric && ` in ${fabric.name}`}: <span className="font-bold">{tierPrice(tier)}</span> per piece
              {tier.priceFrom > 0 && (
                <span className="block text-xs text-muted-foreground">
                  Roughly {tier.priceTo > tier.priceFrom ? lkrShort(tier.priceFrom * pieces, tier.priceTo * pieces) : lkrShort(tier.priceFrom * pieces)} in total
                </span>
              )}
            </>
          ) : pieces < smallest ? (
            `Bulk prices start from ${smallest} pieces.`
          ) : (
            "We will quote this quantity after your request."
          )}
          <span className="block text-xs text-muted-foreground">{PRICE_NOTE}</span>
        </div>
      )}
      <label className={label}>
        Customisation (names, numbers, logo)
        <textarea name="customisation" rows={2} maxLength={1000} className={input} />
      </label>
      <label className={label}>
        Anything else
        <textarea name="message" rows={2} maxLength={1000} className={input} />
      </label>
      <input {...honeypotProps} />
      <p className="text-xs text-muted-foreground">We use these details only to answer your request.</p>
      {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
      <button type="submit" disabled={busy} className={submitButton}>
        {busy && <Loader2 className="size-4 animate-spin" />} Send request
      </button>
    </form>
  );
}
