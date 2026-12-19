"use client";

import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type Review = { id: number; rating: number; comment: string; customerName: string; location: string | null };

const STEP_MS = 3000;
const arrow = "absolute top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center border border-white bg-black text-white hover:bg-white hover:text-black";

export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className={cn("flex gap-0.5", className)}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} aria-hidden="true" className={i < Math.round(rating) ? "size-4 fill-amber-400 text-amber-400" : "size-4 fill-current text-current opacity-20"} />
      ))}
    </span>
  );
}

function Card({ review, sample }: { review: Review; sample: boolean }) {
  return (
    <div className="relative flex h-full w-[calc(100vw-8.5rem)] max-w-80 flex-col bg-white p-5 text-black sm:w-80 sm:p-6">
      <Quote aria-hidden="true" strokeWidth={0} className="absolute top-5 right-5 size-9 fill-black" />
      <Stars rating={review.rating} />
      {sample && <span className="mt-3 self-start rounded-full border border-dashed border-black/40 px-2 py-0.5 text-[10px] font-bold uppercase">Sample</span>}
      <blockquote className="mt-3 flex-1 text-[15px] leading-relaxed">{review.comment}</blockquote>
      <p className="mt-5 flex items-center gap-3 border-t pt-4">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center bg-black text-sm font-bold text-white uppercase">
          {review.customerName.charAt(0)}
        </span>
        <span className="text-sm leading-tight">
          <span className="block font-bold">{review.customerName}</span>
          {review.location && <span className="text-xs text-black/60">{review.location}</span>}
        </span>
      </p>
    </div>
  );
}

/** One line of review cards that slides one card left every few seconds. Pauses on hover. */
export function ReviewSlider({ items, sample }: { items: Review[]; sample: boolean }) {
  const track = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  const repeats = items.length ? Math.max(1, Math.ceil(6 / items.length)) : 1;
  const copy = Array.from({ length: repeats }, () => items).flat();
  const count = copy.length;

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const [a, b] = [el.children[0] as HTMLElement | undefined, el.children[1] as HTMLElement | undefined];
      if (a && b) setStep(b.offsetLeft - a.offsetLeft);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [count]);

  const jump = useCallback((to: number, then?: number) => {
    setAnimate(false);
    setIndex(to);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setAnimate(true);
        if (then !== undefined) setIndex(then);
      }),
    );
  }, []);

  const go = useCallback(
    (dir: -1 | 1) => {
      if (dir === 1) {
        // The end-of-slide event can be missed (hidden tab), so rewind here too and never run past the copies.
        if (index >= count) jump(index % count, (index % count) + 1);
        else setIndex(index + 1);
      } else if (index === 0) jump(count, count - 1);
      else setIndex(index - 1);
    },
    [index, count, jump],
  );

  useEffect(() => {
    if (paused || count === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) go(1);
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [paused, count, go]);

  if (items.length === 0) return null;

  return (
    <div
      className="relative px-10 sm:px-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <button type="button" onClick={() => go(-1)} aria-label="Previous review" className={`${arrow} left-0`}>
        <ChevronLeft className="size-5" />
      </button>
      <button type="button" onClick={() => go(1)} aria-label="Next review" className={`${arrow} right-0`}>
        <ChevronRight className="size-5" />
      </button>
      <div className="overflow-hidden">
        <ul
          ref={track}
          onTransitionEnd={() => index >= count && jump(index - count)}
          className="flex w-max gap-4"
          style={{
            transform: `translateX(${-index * step}px)`,
            transition: animate ? "transform 600ms ease-in-out" : "none",
          }}
        >
          {[...copy, ...copy].map((review, i) => (
            <li key={i} aria-hidden={i >= count} className="shrink-0">
              <Card review={review} sample={sample} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
