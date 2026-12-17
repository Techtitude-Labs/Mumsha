"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { ProductImage } from "./product-image";

/** A two-column grid on larger screens; a swipeable strip with a counter on phones. */
export function ProductGallery({ images, name }: { images: { url: string; alt: string }[]; name: string }) {
  const [index, setIndex] = useState(0);
  const list = images.length ? images : [{ url: "", alt: name }];

  return (
    <div className="relative">
      <ul
        onScroll={(event) => {
          const strip = event.currentTarget;
          setIndex(Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth)));
        }}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto sm:grid sm:grid-cols-2 sm:gap-2 sm:overflow-visible"
      >
        {list.map((image, i) => (
          <li
            key={`${image.url}-${i}`}
            className={cn("relative aspect-[5/6] w-full shrink-0 snap-center overflow-hidden bg-white", list.length === 1 && "sm:col-span-2")}
          >
            <ProductImage src={image.url} alt={image.alt} sizes="(min-width: 640px) 33vw, 100vw" quality={90} priority={i < 2} className="object-contain" />
          </li>
        ))}
      </ul>
      {list.length > 1 && (
        <p className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold sm:hidden" aria-live="polite">
          {Math.min(index, list.length - 1) + 1}/{list.length}
        </p>
      )}
    </div>
  );
}
