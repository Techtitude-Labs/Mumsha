"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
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
  // The shirts look like part of the photo, so they swing and a label invites a tap or click until one has been opened.
  const [tried, setTried] = useState(false);
  // The back views are only seen in the popup, so they are fetched once the page is up, ready for the first turn.
  useEffect(() => {
    for (const [id] of JERSEYS) new window.Image().src = cutout(id, "back");
  }, []);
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
                  setTried(true);
                }}
                aria-label={`${country} jersey`}
                style={{ animationDelay: `${i * 0.14}s` }}
                className={`group block size-full origin-top transition-transform duration-300 hover:rotate-1 focus-visible:rotate-1 ${tried ? "" : "jersey-nudge"}`}
              >
                <Image
                  src={cutout(id, "front")}
                  alt=""
                  fill
                  preload
                  // Served as-is, so the popup shows the very file already loaded here, with no blank moment.
                  unoptimized
                  className="-translate-y-[1.1%] object-contain brightness-[0.92] drop-shadow-[8px_10px_10px_rgba(0,0,0,0.55)] transition-[filter] group-hover:brightness-105"
                />
              </Link>
            </li>
          ))}
        </ul>
        </div>
        {/* Under the shirts, which end 83% down the photo. Outside the photo's box, so the bottom shade doesn't cover it. */}
        {!tried && products.some(Boolean) && (
          <p aria-hidden="true" className="pointer-events-none absolute top-[87%] lg:top-[81%] lg:[@media(max-height:700px)]:top-[77%] left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold whitespace-nowrap text-black uppercase shadow-lg sm:px-4 sm:text-xs">
            <Image src="/icons/tap-hand.png" alt="" width={18} height={18} unoptimized className="size-4 motion-safe:animate-bounce sm:size-[18px]" />
            <span className="[@media(hover:hover)]:hidden">Tap to view</span>
            <span className="hidden [@media(hover:hover)]:inline">Click to view</span>
          </p>
        )}
      </div>

      {/* Below the photo on phones and tablets; over the lower shelves on wider screens. */}
      <div className="relative z-20 flex items-center justify-between gap-3 px-3 py-5 text-left sm:px-6 lg:absolute lg:inset-x-0 lg:bottom-0 lg:bg-gradient-to-t lg:from-black/90 lg:to-transparent lg:px-[max(1.5rem,(100%-80rem)/2+1.5rem)] lg:pt-10 lg:pb-6">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-[0.12em] uppercase sm:text-xs sm:tracking-[0.25em]">{eyebrow}</p>
          <h1 className="text-[clamp(1.15rem,5.2vw,2rem)] leading-tight font-extrabold uppercase drop-shadow-lg lg:text-[clamp(1.6rem,3.2vw,3rem)]">{heading}</h1>
        </div>
        <Link href="/shop" className="shrink-0 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-black uppercase transition-colors hover:bg-brand hover:text-white sm:px-8 sm:py-3 sm:text-sm">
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
