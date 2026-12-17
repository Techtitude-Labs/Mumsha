import type { Metadata } from "next";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  const buyNow = (await searchParams).mode === "buy-now";
  const settings = await getSettings();
  const { deliveryFee, localDistrict, localDeliveryFee, freeDeliveryThreshold } = settings;
  return (
    <div className="wrap py-8">
      <h1 className="section-title mb-5">Checkout</h1>
      <CheckoutForm
        rules={{ deliveryFee, localDistrict, localDeliveryFee, freeDeliveryThreshold }}
        bankDetails={settings.bankDetails}
        buyNow={buyNow}
      />
    </div>
  );
}
