"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ProductView } from "@/lib/types";
import { ShopCard } from "./shop-card";

const arrow =
  "absolute top-[38%] z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-md hover:bg-black hover:text-white";

export function ProductCarousel({ products, label }: { products: ProductView[]; label: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setScrollable(element.scrollWidth > element.clientWidth + 4));
    observer.observe(element);
    return () => observer.disconnect();
  }, [products.length]);

  function scroll(direction: 1 | -1) {
    const element = track.current;
    if (!element) return;
    const end = element.scrollWidth - element.clientWidth;
    // Loop round when already at either end.
    if (direction === 1 && element.scrollLeft >= end - 4) element.scrollTo({ left: 0, behavior: "smooth" });
    else if (direction === -1 && element.scrollLeft <= 4) element.scrollTo({ left: end, behavior: "smooth" });
    else element.scrollBy({ left: direction * element.clientWidth, behavior: "smooth" });
  }

  return (
    <div className="relative" role="region" aria-label={label}>
      <ul ref={track} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto">
        {products.map((product) => (
          <li key={product.id} className="relative w-1/2 shrink-0 snap-start px-1 md:w-1/3 lg:w-1/4">
            <ShopCard product={product} />
          </li>
        ))}
      </ul>
      {scrollable && (
        <>
          <button type="button" className={`${arrow} -left-3`} onClick={() => scroll(-1)} aria-label="Previous jerseys">
            <ChevronLeft className="size-5" strokeWidth={3} />
          </button>
          <button type="button" className={`${arrow} -right-3`} onClick={() => scroll(1)} aria-label="Next jerseys">
            <ChevronRight className="size-5" strokeWidth={3} />
          </button>
        </>
      )}
    </div>
  );
}
