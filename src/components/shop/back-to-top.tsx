"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useState } from "react";

/** Appears once the page is scrolled down; sits above the WhatsApp button. */
export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const update = () => setVisible(window.scrollY > 400);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      }}
      style={{ marginBottom: "var(--float-lift, 0px)" }}
      className={`fixed right-4 bottom-20 z-30 flex size-12 items-center justify-center border border-white/30 bg-black text-white shadow-lg transition-[opacity,translate,background-color,color] hover:bg-white hover:text-black sm:right-6 sm:bottom-24 sm:size-14 print:hidden ${visible ? "opacity-100" : "invisible translate-y-3 opacity-0"}`}
    >
      <ArrowUp className="size-5 sm:size-6" />
    </button>
  );
}
