import Link from "next/link";
import type { ProductView } from "@/lib/types";
import { discountPercent, Price } from "./price";
import { ProductImage } from "./product-image";

export function ProductTile({
  product,
  priority,
  sizes,
}: {
  product: ProductView;
  priority?: boolean;
  sizes?: string;
}) {
  const off = discountPercent(product);
  return (
    <div className="relative aspect-[167/175] overflow-hidden bg-muted">
      <ProductImage
        src={product.images[0]?.url}
        alt={product.name}
        sizes={sizes}
        priority={priority}
        className="transition-transform duration-500 group-hover:scale-105"
      />
      {off > 0 && (
        <span className="absolute top-2 left-2 bg-brand px-2 py-0.5 text-xs font-bold text-white">
          -{off}%
        </span>
      )}
    </div>
  );
}

/** The simple card of the reference design: picture, name and price. */
export function ProductCard({ product, sizes }: { product: ProductView; sizes?: string }) {
  return (
    <Link href={`/product/${product.slug}`} className="group block text-center">
      <ProductTile product={product} sizes={sizes} />
      <h3 className="mt-2.5 px-1 text-[13px] leading-snug font-bold uppercase">{product.name}</h3>
      <Price product={product} className="mt-0.5 px-1 text-xs sm:text-[13px]" />
    </Link>
  );
}
