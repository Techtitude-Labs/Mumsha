"use client";

import { useEffect, useRef } from "react";

const DURATION = 1800;
const format = (number: number) => number.toLocaleString("en-US");

function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      let start = 0;
      const step = (now: number) => {
        start ||= now;
        const progress = Math.min((now - start) / DURATION, 1);
        element.textContent = format(Math.round(to * (1 - (1 - progress) ** 3)));
        if (progress < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    element.textContent = "0";
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      element.textContent = format(to);
    };
  }, [to]);

  // The server sends the final number, so it still shows without JavaScript.
  return <span ref={ref}>{format(to)}</span>;
}

export function StatCards({ stats }: { stats: { number: number; label: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-3">
      {stats.map((stat, index) => (
        <li key={index} className="min-w-40 flex-1 bg-black px-6 py-7 text-center text-white">
          <span className="block text-5xl font-bold tabular-nums">
            <CountUp to={stat.number} />+
          </span>
          <span className="mt-2 block text-xs font-bold tracking-[0.2em] uppercase">{stat.label}</span>
        </li>
      ))}
    </ul>
  );
}
