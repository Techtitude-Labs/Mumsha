"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type Item = { name: string; logoUrl: string; href?: string };

const tile = "flex min-h-20 w-36 flex-col items-center justify-center gap-2 border-b-4 border-black px-2 pb-3 sm:w-40";

const arrow = "absolute top-1/2 z-10 hidden size-9 -translate-y-1/2 items-center justify-center border border-black bg-white hover:bg-black hover:text-white sm:flex";

/**
 * A row of names, each with its logo when one has been uploaded. A short list is
 * centred; once it no longer fits, the row scrolls sideways with arrows.
 */
export function LogoWall({ title, items }: { title: string; items: Item[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft > 4, end: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [measure, items.length]);

  if (items.length === 0) return null;

  const scrollBy = (dir: -1 | 1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="relative">
        {edge.start && (
          <button type="button" onClick={() => scrollBy(-1)} aria-label={`Scroll ${title} left`} className={`${arrow} left-0`}>
            <ChevronLeft className="size-5" />
          </button>
        )}
        {edge.end && (
          <button type="button" onClick={() => scrollBy(1)} aria-label={`Scroll ${title} right`} className={`${arrow} right-0`}>
            <ChevronRight className="size-5" />
          </button>
        )}
        {/* w-fit + mx-auto centres a short row without clipping a long one. */}
        <ul
          ref={track}
          onScroll={measure}
          className="no-scrollbar mx-auto flex w-fit max-w-full snap-x items-stretch gap-4 overflow-x-auto scroll-smooth sm:gap-8"
        >
          {items.map((item, i) => {
            const content = (
              <>
                {item.logoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- owner uploads of any shape
                  <img src={item.logoUrl} alt="" loading="lazy" className="h-16 w-full object-contain" />
                )}
                <span className={item.logoUrl ? "text-xs leading-tight font-bold uppercase" : "text-lg leading-tight font-extrabold uppercase"}>{item.name}</span>
              </>
            );
            return (
              <li key={i} className="flex shrink-0 snap-start">
                {item.href ? (
                  <Link href={item.href} className={`${tile} transition-colors hover:bg-muted`}>{content}</Link>
                ) : (
                  <div className={tile}>{content}</div>
                )}
              </li>
            );
          })}
        </ul>
    </div>
  );
}
