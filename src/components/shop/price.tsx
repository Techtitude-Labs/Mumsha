import { lkrRange } from "@/lib/format";
import type { ProductView } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Price({ product, className }: { product: ProductView; className?: string }) {
  const discounted = product.discountPrice !== null;
  return (
    <p className={cn("flex flex-wrap items-center justify-center gap-x-2", className)}>
      {discounted && (
        <s className="text-muted-foreground">
          <span className="sr-only">Original price </span>
          {lkrRange(product.originalMin, product.originalMax)}
        </s>
      )}
      <span className={cn(discounted && "font-semibold text-brand")}>
        {discounted && <span className="sr-only">Sale price </span>}
        {lkrRange(product.priceMin, product.priceMax)}
      </span>
    </p>
  );
}

export function discountPercent(product: ProductView): number {
  if (product.discountPrice === null) return 0;
  return Math.round((1 - product.discountPrice / product.price) * 100);
}
