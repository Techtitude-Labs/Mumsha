"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { ProductImage } from "./product-image";
import { ProductLightbox } from "./product-lightbox";

/** One large picture with a column of thumbnails on its left, sized so that five of them are exactly as tall as the picture. The large picture can be swiped, and opens full screen when clicked. */
export function ProductGallery({ images, name }: { images: { url: string; alt: string }[]; name: string }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const stripRef = useRef<HTMLUListElement>(null);
  const list = images.length ? images : [{ url: "", alt: name }];
  const active = Math.min(index, list.length - 1);

  const show = (i: number) => {
    setIndex(i);
    const strip = stripRef.current;
    strip?.scrollTo({ left: i * strip.clientWidth });
  };

  return (
    <div className="@container mx-auto w-full sm:max-w-[30rem] lg:max-w-none">
      <div className="flex justify-center gap-2 px-3 pt-3 sm:gap-4 sm:px-0 sm:pt-0">
        {list.length > 1 && (
          <div className="relative w-[calc(19.355cqw-11.35px)] shrink-0 sm:w-[calc((100cqw-64px)/6)] lg:w-[calc((80cqw-48px)/5)]">
            <ul className="no-scrollbar absolute inset-0 flex flex-col gap-2 overflow-y-auto sm:gap-3">
              {list.map((image, i) => (
                <li key={`${image.url}-${i}`} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => show(i)}
                    aria-label={`Show picture ${i + 1} of ${list.length}`}
                    aria-current={i === active}
                    className={cn(
                      "relative block aspect-square w-full cursor-pointer overflow-hidden rounded-xl border-2 bg-white sm:rounded-2xl",
                      i === active ? "border-[#6e1018]" : "border-neutral-200 hover:border-neutral-400",
                    )}
                  >
                    <ProductImage src={image.url} alt="" sizes="96px" className="object-contain p-1" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ul
          ref={stripRef}
          onScroll={(event) => {
            const strip = event.currentTarget;
            setIndex(Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth)));
          }}
          className="no-scrollbar flex min-w-0 flex-1 snap-x snap-mandatory self-start overflow-x-auto bg-white"
        >
          {list.map((image, i) => (
            <li key={`${image.url}-${i}`} className="relative aspect-[5/6] w-full shrink-0 snap-center sm:aspect-square lg:aspect-auto lg:h-[80cqw]">
              <ProductImage src={image.url} alt={image.alt} sizes="(min-width: 768px) 42vw, 85vw" quality={90} priority={i === 0} className="object-contain" />
              {image.url && (
                <button type="button" onClick={() => setOpen(true)} aria-label={`Look closer at picture ${i + 1}`} className="absolute inset-0 cursor-zoom-in">
                  <span className="absolute right-2 bottom-2 flex size-9 items-center justify-center border border-neutral-200 bg-white/90 text-neutral-900">
                    <Image src="/view-icon.png" alt="" width={20} height={20} />
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
        {open && <ProductLightbox images={list} index={active} onShow={show} onClose={() => setOpen(false)} />}
      </div>
    </div>
  );
}
