import { z } from "zod";
import { lkrShort } from "./format";

// Price ranges per piece for bulk orders, set on the dashboard's Bulk Pricing page.
// A maxQty of 0 means "and above"; a price of 0 means it is left open.

export const MAX_TIERS = 10;

export const PRICE_NOTE = "A guide only. The final price is discussed after your request.";

const quantity = z.coerce.number().int().max(100_000);
const price = z.coerce.number().int().min(0).max(1_000_000);

const tierSchema = z
  .object({ minQty: quantity.min(1, "Each range needs a starting quantity"), maxQty: quantity.min(0), priceFrom: price, priceTo: price })
  .refine((t) => t.maxQty === 0 || t.maxQty >= t.minQty, "A range cannot end below its starting quantity")
  .refine((t) => t.priceTo === 0 || (t.priceFrom > 0 && t.priceTo >= t.priceFrom), "The highest price must not be below the lowest price");

export type BulkTier = z.infer<typeof tierSchema>;

export const bulkPricingSchema = z
  .array(tierSchema)
  .max(MAX_TIERS)
  .transform((tiers) => [...tiers].sort((a, b) => a.minQty - b.minQty))
  .refine((tiers) => tiers.every((t, i) => i === 0 || (tiers[i - 1].maxQty !== 0 && tiers[i - 1].maxQty < t.minQty)), "Quantity ranges must not overlap");

export const MAX_FABRICS = 12;

/** A fabric and its own price ranges by order quantity, managed on the Bulk Pricing page. */
export const fabricSchema = z.object({
  name: z.string().trim().min(1, "Give each fabric a name").max(40),
  tiers: bulkPricingSchema,
});
export type FabricPricing = z.infer<typeof fabricSchema>;

export const fabricsSchema = z
  .array(fabricSchema)
  .max(MAX_FABRICS)
  .refine((list) => new Set(list.map((f) => f.name.toLowerCase())).size === list.length, "Each fabric can only be listed once");

export const tierFor = (tiers: BulkTier[], qty: number) => tiers.find((t) => qty >= t.minQty && (t.maxQty === 0 || qty <= t.maxQty));

export const tierQuantity = (t: BulkTier) => (t.maxQty === 0 ? `${t.minQty}+ pieces` : `${t.minQty} – ${t.maxQty} pieces`);

export function tierPrice(t: BulkTier): string {
  if (t.priceFrom === 0) return "To be discussed";
  return t.priceTo === 0 ? `From ${lkrShort(t.priceFrom)}` : lkrShort(t.priceFrom, t.priceTo);
}
