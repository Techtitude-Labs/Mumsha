"use client";

import Link from "next/link";
import { lkrShort } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProductView } from "@/lib/types";
import { discountPercent } from "./price";
import { ProductImage } from "./product-image";
import { SaveButton } from "./save-button";

const SIZES = "(min-width: 1280px) 20vw, (min-width: 768px) 30vw, 50vw";

/** Product card: picture, name, price, kept simple. Sizes and WhatsApp actions are on the product page. */
export function ShopCard({ product, priority }: { product: ProductView; priority?: boolean }) {
  const href = `/product/${product.slug}`;
  const [first, second] = product.images;
  const off = discountPercent(product);

  return (
    <article className="flex h-full flex-col text-left">
      <div className="group relative aspect-[5/6] overflow-hidden bg-white">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="absolute inset-0">
          <ProductImage src={first?.url} alt={product.name} sizes={SIZES} priority={priority} className={cn("object-contain", second && "transition-opacity duration-300 group-hover:opacity-0")} />
          {second && (
            // The back of the shirt, shown on hover.
            <ProductImage src={second.url} alt="" sizes={SIZES} className="object-contain opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          )}
        </Link>

        <SaveButton productId={product.id} name={product.name} className="absolute top-1 right-1" />
        {off > 0 && (
          <span className="pointer-events-none absolute top-2 left-2 bg-brand px-1.5 py-0.5 text-[11px] font-bold text-white">-{off}%</span>
        )}
      </div>

      <h3 className="mt-2.5 line-clamp-2 min-h-[2.6em] text-[13px] leading-[1.3]">
        <Link href={href} className="hover:underline">{product.name}</Link>
      </h3>
      {product.priceMax > 0 && (
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-bold">{lkrShort(product.priceMin, product.priceMax)}</span>
          {product.discountPrice !== null && (
            <s className="text-xs text-muted-foreground">
              <span className="sr-only">Original price </span>
              {lkrShort(product.originalMin, product.originalMax)}
            </s>
          )}
        </p>
      )}
    </article>
  );
}
