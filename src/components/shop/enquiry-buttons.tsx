"use client";

import { createContext, useContext, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/icons";
import type { BulkTier, FabricPricing } from "@/lib/bulk-pricing";
import type { ProductView } from "@/lib/types";
import { cn } from "@/lib/utils";
import { bulkOrderMessage, productInquiryMessage, whatsappLink } from "@/lib/whatsapp";
import { BulkRequestForm } from "./bulk-request-form";
import { Modal } from "./modal";

const ShopNumber = createContext("");
const BulkTiers = createContext<BulkTier[]>([]);
const Fabrics = createContext<FabricPricing[]>([]);

/** Makes the WhatsApp number and bulk price ranges from the dashboard available across the shop. */
export function WhatsAppNumberProvider({ number, tiers, fabrics, children }: { number: string; tiers: BulkTier[]; fabrics: FabricPricing[]; children: React.ReactNode }) {
  return (
    <ShopNumber value={number}>
      <BulkTiers value={tiers}><Fabrics value={fabrics}>{children}</Fabrics></BulkTiers>
    </ShopNumber>
  );
}

export const useBulkTiers = () => useContext(BulkTiers);
/** The fabrics a product offers, each with its own bulk prices. */
export const useProductFabrics = (product: ProductView) => {
  const all = useContext(Fabrics);
  return product.fabrics.flatMap((name) => all.find((f) => f.name === name) ?? []);
};

const subscribe = () => () => {};

export function EnquiryButtons({ product, size, color, fabric, large }: { product: ProductView; size?: string; color?: string; fabric?: string; large?: boolean }) {
  const number = useContext(ShopNumber);
  const fabrics = useProductFabrics(product);
  const shopTiers = useBulkTiers();
  const [bulkOpen, setBulkOpen] = useState(false);
  // Links in the message must be full addresses, so they use the site the customer is on.
  const origin = useSyncExternalStore(subscribe, () => process.env.NEXT_PUBLIC_SITE_URL || window.location.origin, () => "");
  const absolute = (path: string) => new URL(path, origin || "http://localhost:3000").href;
  const image = product.images[0]?.url;
  const details = {
    name: product.name,
    url: absolute(`/product/${product.slug}`),
    image: image ? absolute(image) : undefined,
    size: size || undefined,
    color: color || (product.colors.length === 1 ? product.colors[0] : undefined),
    fabric: fabric || undefined,
    sizes: product.sizes.map((s) => s.size),
    colors: product.colors,
    fabrics: product.fabrics,
  };
  const base = cn("flex w-full items-center justify-center gap-1.5 rounded-full text-center font-bold", large ? "h-12 text-sm" : "min-h-9 px-2 py-1.5 text-[11px] leading-tight");
  const enquiry = whatsappLink(number, productInquiryMessage(details));
  const enquiryStyle = cn(base, "bg-[#25d366] text-black hover:bg-[#1fbd5a]");
  const enquiryContent = (
    <>
      <WhatsAppIcon className={large ? "size-5" : "size-4 shrink-0"} />
      Enquire on WhatsApp
    </>
  );

  return (
    <div className="flex flex-col gap-2">
      {enquiry ? (
        <a href={enquiry} target="_blank" rel="noopener noreferrer" aria-label={`Enquire on WhatsApp: ${product.name}`} className={enquiryStyle}>
          {enquiryContent}
        </a>
      ) : (
        <button type="button" onClick={() => toast.info("Our WhatsApp number is coming soon.")} className={enquiryStyle}>
          {enquiryContent}
        </button>
      )}
      <button type="button" onClick={() => setBulkOpen(true)} aria-label={`Request Bulk Order: ${product.name}`} className={cn(base, "border border-black text-black hover:bg-black hover:text-white")}>
        Request Bulk Order
      </button>
      <Modal open={bulkOpen} onOpenChange={setBulkOpen} title="Request a bulk order" description={product.name}>
        <BulkRequestForm product={product} fabrics={fabrics} tiers={shopTiers} color={color} fabric={fabric} whatsappHref={whatsappLink(number, bulkOrderMessage(details))} />
      </Modal>
    </div>
  );
}
