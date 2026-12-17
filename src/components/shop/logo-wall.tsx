"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type Item = { name: string; logoUrl: string; href?: string };

const tile = "flex h-36 w-[var(--vw,10rem)] flex-col items-center justify-center gap-2 border-b-4 border-black px-2 pb-3";
const arrow = "absolute top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center border border-black bg-white hover:bg-black hover:text-white";
const STEP_MS = 2000;

function Tile({ item }: { item: Item }) {
  const content = (
    <>
      {item.logoUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- owner uploads of any shape
        <img src={item.logoUrl} alt="" loading="lazy" draggable={false} className="h-16 w-full object-contain" />
      )}
      <span className={item.logoUrl ? "text-xs leading-tight font-bold uppercase" : "text-lg leading-tight font-extrabold uppercase"}>{item.name}</span>
    </>
  );
  return item.href ? (
    <Link href={item.href} className={`${tile} transition-colors hover:bg-muted`}>{content}</Link>
  ) : (
    <div className={tile}>{content}</div>
  );
}

/**
 * One line of names and logos. Every second it slides one logo to the left, and
 * the arrows move it by hand. The list is laid out twice, so after the last logo
 * it quietly jumps back to the start with no visible gap. It pauses on hover.
 */
export function LogoWall({ items, title = "logos" }: { items: Item[]; title?: string }) {
  const track = useRef<HTMLUListElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);

  // A short list must still fill the screen, so repeat it until it does.
  const repeats = items.length ? Math.max(1, Math.ceil(10 / items.length)) : 1;
  const copy = Array.from({ length: repeats }, () => items).flat();
  const count = copy.length;

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      // On phones one logo fills the whole visible width.
      if (view.current) {
        if (window.matchMedia("(min-width: 640px)").matches) el.style.removeProperty("--vw");
        else el.style.setProperty("--vw", `${view.current.clientWidth}px`);
      }
      const [a, b] = [el.children[0] as HTMLElement | undefined, el.children[1] as HTMLElement | undefined];
      if (a && b) setStep(b.offsetLeft - a.offsetLeft);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (view.current) observer.observe(view.current);
    return () => observer.disconnect();
  }, [count]);

  /** Moves without animating, then turns the animation back on. */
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
      if (dir === 1) setIndex((i) => i + 1);
      else if (index === 0) jump(count, count - 1);
      else setIndex((i) => i - 1);
    },
    [index, count, jump],
  );

  useEffect(() => {
    if (paused || count === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => go(1), STEP_MS);
    return () => clearInterval(timer);
  }, [paused, count, go]);

  if (items.length === 0) return null;

  return (
    <div
      className="relative px-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <button type="button" onClick={() => go(-1)} aria-label={`Previous ${title}`} className={`${arrow} left-0`}>
        <ChevronLeft className="size-5" />
      </button>
      <button type="button" onClick={() => go(1)} aria-label={`Next ${title}`} className={`${arrow} right-0`}>
        <ChevronRight className="size-5" />
      </button>
      <div ref={view} className="overflow-hidden">
        <ul
          ref={track}
          onTransitionEnd={() => index >= count && jump(index - count)}
          className="flex w-max gap-0 sm:gap-8 sm:[--vw:11rem]"
          style={{
            transform: `translateX(${-index * step}px)`,
            transition: animate ? "transform 500ms ease-in-out" : "none",
          }}
        >
          {[...copy, ...copy].map((item, i) => (
            <li key={i} aria-hidden={i >= count} className="shrink-0">
              <Tile item={item} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
