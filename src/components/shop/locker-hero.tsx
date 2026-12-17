"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useId, useRef, useState } from "react";
import type { ProductView } from "@/lib/types";
import { DEFAULT_LABELS, Defs, Detail } from "./clothing-rail-hero";
import { Price } from "./price";

// The homepage hero: jersey cut-outs hanging on the rod of the locker-room photo.
// All positions are percentages of the photo (2752 x 1536), so they stay on the rod at any width.

// Left to right.
const JERSEYS = [
  ["argentina", "Argentina"],
  ["colombia", "Colombia"],
  ["croatia", "Croatia"],
  ["japan", "Japan"],
  ["portugal", "Portugal"],
  ["france", "France"],
  ["spain", "Spain"],
] as const;

// Jerseys photographed on their own wooden hanger and cut out by scripts/hanger-cutouts.mjs.
const cutout = (id: string, side: "front" | "back") => `/Jersey/cutouts/${id}-hero2-${side}.webp`;

export function LockerHero({ eyebrow, heading, products }: { eyebrow: string; heading: string; products: (ProductView | null)[] }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [lifted, setLifted] = useState(false);
  // Stable, because the detail view restarts its fly-out animation when these change.
  const source = useCallback(() => (open === null ? null : (links.current[open]?.getBoundingClientRect() ?? null)), [open]);
  const close = useCallback(() => {
    if (open !== null) links.current[open]?.focus({ preventScroll: true });
    setOpen(null);
  }, [open]);
  const product = open === null ? null : products[open];

  return (
    <section className="relative bg-[#12150f] text-white">
      {/* Wider than phones, the hero is never taller than the screen below the header (5.5rem): the top of the
          photo is cropped away, and on very short screens the photo also gets narrower so the shirts stay whole. */}
      <div className="relative overflow-hidden sm:h-[min(55.81vw,calc(100svh-4rem))]">
        <div className="relative aspect-[2752/1536] sm:absolute sm:bottom-0 sm:left-1/2 sm:w-[min(100%,calc((100svh-4rem)*2.35))] sm:-translate-x-1/2">
        <Image src="/Hero-Jersey/Background-2.jpeg" alt="" fill priority sizes="100vw" quality={90} className="object-cover" />

        <ul>
          {JERSEYS.map(([id, country], i) => (
            // Without a product (hidden or deleted) the shirt stays a plain link to the category.
            <li key={id} style={{ left: `${13.8 + i * 12.6}%`, visibility: lifted && open === i ? "hidden" : undefined }} className="absolute top-[30.2%] h-[61.6%] w-[22.2%] -translate-x-1/2 hover:z-10">
              <Link
                ref={(node) => {
                  links.current[i] = node;
                }}
                href={products[i] ? `/product/${products[i].slug}` : "/shop?category=custom-jerseys"}
                onClick={(event) => {
                  if (!products[i] || event.metaKey || event.ctrlKey || event.shiftKey) return;
                  event.preventDefault();
                  setOpen(i);
                }}
                aria-label={`${country} jersey`}
                className="group block size-full origin-top transition-transform duration-300 hover:rotate-1 focus-visible:rotate-1"
              >
                <Image
                  src={cutout(id, "front")}
                  alt=""
                  fill
                  priority
                  sizes="23vw"
                  className="-translate-y-[1.1%] object-contain brightness-[0.92] drop-shadow-[8px_10px_10px_rgba(0,0,0,0.55)] transition-[filter] group-hover:brightness-105"
                />
              </Link>
            </li>
          ))}
        </ul>
        </div>
      </div>

      {/* Below the photo on phones; over the lower shelves on wider screens. */}
      <div className="relative z-20 flex flex-col items-center gap-3 px-5 py-6 text-center sm:absolute sm:inset-x-0 sm:bottom-0 sm:flex-row sm:justify-between sm:bg-gradient-to-t sm:from-black/90 sm:to-transparent sm:px-[3vw] sm:pt-10 sm:text-left">
        <div>
          <p className="text-xs font-semibold tracking-[0.25em] uppercase">{eyebrow}</p>
          <h1 className="text-[clamp(1.6rem,3.5vw,3.5rem)] leading-tight font-extrabold uppercase drop-shadow-lg">{heading}</h1>
        </div>
        <Link href="/shop" className="shrink-0 rounded-full bg-white px-8 py-3 text-sm font-bold text-black uppercase transition-colors hover:bg-brand hover:text-white">
          Shop Now
        </Link>
      </div>

      {open !== null && product && (
        <>
          <Defs uid={uid} />
          <Detail
            uid={uid}
            item={{
              id: JERSEYS[open][0],
              name: product.name,
              description: product.description,
              image: cutout(JERSEYS[open][0], "front"),
              backImage: cutout(JERSEYS[open][0], "back"),
              tuckHanger: false,
              price: <Price product={product} className="justify-center text-2xl font-bold md:justify-start" />,
              href: `/product/${product.slug}`,
              hrefLabel: "View jersey",
            }}
            index={open}
            total={JERSEYS.length}
            hanger="none"
            labels={DEFAULT_LABELS}
            reduced={window.matchMedia("(prefers-reduced-motion: reduce)").matches}
            source={source}
            onLift={setLifted}
            onClose={close}
          />
        </>
      )}
    </section>
  );
}
