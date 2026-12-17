"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { Dialog } from "radix-ui";
import { useState } from "react";

const arrow = "absolute top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white hover:bg-black";

/** How much room each tile takes, so that the grid has no holes. */
function span(index: number, count: number) {
  const last = index === count - 1;
  const mobile = index === 0 ? "col-span-2 row-span-2" : last && count % 2 === 0 ? "col-span-2" : "";
  let desktop = index === 0 ? "md:col-span-2 md:row-span-2" : "md:col-span-1";
  if (count === 1) desktop = "md:col-span-3 md:row-span-2";
  if (count === 2 && last) desktop = "md:col-span-1 md:row-span-2";
  if (count === 4 && last) desktop = "md:col-span-3";
  if (count === 5 && last) desktop = "md:col-span-2";
  return `${mobile} ${desktop}`;
}

export function GarmentGallery({ images, name }: { images: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const step = (by: number) => setOpen((i) => (i === null ? i : (i + by + images.length) % images.length));
  const unoptimized = (src: string) => src.startsWith("/uploads/");

  return (
    <>
      <ul className="grid auto-rows-[8rem] grid-cols-2 gap-2 sm:auto-rows-[11rem] md:grid-cols-3 md:gap-3 lg:auto-rows-[14rem]">
        {images.map((src, i) => (
          <li key={`${i}-${src}`} className={`relative overflow-hidden rounded-lg bg-neutral-100 ${span(i, images.length)}`}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`Enlarge picture ${i + 1}`} className="group absolute inset-0 cursor-zoom-in">
              <Image
                src={src}
                alt={`${name} gallery picture ${i + 1}`}
                fill
                sizes={i === 0 ? "(min-width: 768px) 660px, 100vw" : "(min-width: 768px) 330px, 50vw"}
                unoptimized={unoptimized(src)}
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog.Root open={open !== null} onOpenChange={(next) => !next && setOpen(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/90" />
          <Dialog.Content
            aria-describedby={undefined}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") step(-1);
              if (e.key === "ArrowRight") step(1);
            }}
            className="fixed inset-3 z-50 sm:inset-8"
          >
            <Dialog.Title className="sr-only">
              Picture {(open ?? 0) + 1} of {images.length}
            </Dialog.Title>
            {open !== null && images[open] && (
              <Image src={images[open]} alt={`${name} gallery picture ${open + 1}`} fill sizes="100vw" unoptimized={unoptimized(images[open])} className="object-contain" />
            )}
            {images.length > 1 && (
              <>
                <button type="button" onClick={() => step(-1)} aria-label="Previous picture" className={`${arrow} left-0`}>
                  <ChevronLeft className="size-6" />
                </button>
                <button type="button" onClick={() => step(1)} aria-label="Next picture" className={`${arrow} right-0`}>
                  <ChevronRight className="size-6" />
                </button>
              </>
            )}
            <Dialog.Close aria-label="Close" className="absolute top-0 right-0 rounded-full bg-black/60 p-2 text-white hover:bg-black">
              <X className="size-6" />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
