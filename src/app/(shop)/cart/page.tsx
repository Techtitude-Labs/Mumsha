import type { Metadata } from "next";
import { CartView } from "@/components/shop/cart-view";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Your Cart", robots: { index: false } };

export default async function CartPage() {
  const { deliveryFee, localDistrict, localDeliveryFee, freeDeliveryThreshold } = await getSettings();
  return (
    <div className="wrap py-8">
      <h1 className="section-title mb-5">Your Cart</h1>
      <CartView rules={{ deliveryFee, localDistrict, localDeliveryFee, freeDeliveryThreshold }} />
    </div>
  );
}
