import type { Metadata } from "next";
import { Faq } from "@/components/shop/faq";
import { lkr } from "@/lib/format";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Delivery Info" };

export default async function DeliveryInfoPage() {
  const settings = await getSettings();
  return (
    <div className="wrap py-10">
      <div className="max-w-5xl">
        <h1 className="section-title mb-5">Delivery Info</h1>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Island-wide delivery: {lkr(settings.deliveryFee)}</li>
          {settings.localDistrict && (
            <li>
              Within {settings.localDistrict} district: {lkr(settings.localDeliveryFee)}
            </li>
          )}
          {settings.freeDeliveryThreshold > 0 && <li>Free delivery on orders of {lkr(settings.freeDeliveryThreshold)} or more</li>}
        </ul>
        <Faq />
      </div>
    </div>
  );
}
