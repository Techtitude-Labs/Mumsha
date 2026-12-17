"use client";

import { Heart, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ProductView } from "@/lib/types";
import { useHydrated } from "./cart-store";
import { useSaved } from "./saved-store";
import { ShopCard } from "./shop-card";

export function SavedView() {
  const hydrated = useHydrated();
  const ids = useSaved();
  const key = ids.join(",");
  const [loaded, setLoaded] = useState<{ key: string; items: ProductView[]; failed: boolean } | null>(null);

  useEffect(() => {
    if (!key) return;
    let current = true;
    Promise.all(
      key.split(",").map(async (id) => {
        const response = await fetch(`/api/products/${id}`);
        // A jersey that has since been removed is simply left out.
        if (response.status === 404) return null;
        if (!response.ok) throw new Error("Request failed");
        return ((await response.json()) as { product: ProductView }).product;
      }),
    )
      .then((items) => current && setLoaded({ key, items: items.filter((i) => i !== null), failed: false }))
      .catch(() => current && setLoaded({ key, items: [], failed: true }));
    return () => {
      current = false;
    };
  }, [key]);

  // While reloading after a change, keep showing the ones still saved.
  const items = (loaded?.items ?? []).filter((item) => ids.includes(item.id));
  const waiting = !hydrated || (ids.length > 0 && !loaded) || (items.length === 0 && ids.length > 0 && loaded?.key !== key);

  if (waiting) {
    return (
      <div className="flex justify-center py-20" role="status">
        <Loader2 className="size-8 animate-spin" />
        <span className="sr-only">Loading saved jerseys</span>
      </div>
    );
  }
  if (loaded?.failed && ids.length > 0) {
    return <p role="alert" className="py-16 text-center text-sm">Could not load your saved jerseys. Please refresh the page.</p>;
  }
  if (items.length === 0) {
    return (
      <div className="py-16 text-center">
        <Heart className="mx-auto size-10 text-muted-foreground" />
        <p className="mt-3 text-sm">Tap the heart on a jersey to keep it here.</p>
        <Link href="/shop" className="mt-5 inline-block rounded-full bg-black px-6 py-3 text-sm font-semibold text-white">
          Browse jerseys
        </Link>
      </div>
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-x-2 gap-y-6 md:grid-cols-3 md:gap-x-3 lg:grid-cols-4">
      {items.map((product, index) => (
        <li key={product.id}>
          <ShopCard product={product} priority={index < 4} />
        </li>
      ))}
    </ul>
  );
}
