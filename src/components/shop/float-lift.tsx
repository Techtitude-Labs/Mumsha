"use client";

import { useEffect } from "react";

/**
 * Keeps the floating buttons clear of the footer's bottom bar (copyright and
 * credit line). It writes --float-lift (px) on <html>; the buttons add it to
 * their bottom margin, so they slide up and stop above that line.
 */
export function FloatLift() {
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const bar = document.getElementById("footer-bottom");
      if (!bar) return;
      const base = window.innerWidth >= 640 ? 24 : 16; // the buttons' normal bottom offset
      const gap = 8;
      const lift = Math.max(0, window.innerHeight - bar.getBoundingClientRect().top + gap - base);
      root.style.setProperty("--float-lift", `${Math.round(lift)}px`);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      root.style.removeProperty("--float-lift");
    };
  }, []);

  return null;
}
