"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Tab = "about" | "reviews";

export function ProductTabs({ about, reviews, reviewCount }: { about: React.ReactNode; reviews: React.ReactNode; reviewCount: number }) {
  const [tab, setTab] = useState<Tab>("about");
  const root = useRef<HTMLDivElement>(null);

  // The star rating near the price links to #reviews.
  useEffect(() => {
    const open = (event: MouseEvent) => {
      if (!(event.target as Element).closest('a[href="#reviews"]')) return;
      event.preventDefault();
      setTab("reviews");
      root.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    document.addEventListener("click", open);
    return () => document.removeEventListener("click", open);
  }, []);

  const tabs = [
    { id: "about" as const, label: "About the Product", panel: about },
    { id: "reviews" as const, label: `Reviews (${reviewCount})`, panel: reviews },
  ];

  return (
    <div ref={root} className="scroll-mt-20">
      <div role="tablist" aria-label="Product information" className="grid grid-cols-2 border-b">
        {tabs.map((item) => (
          <button
            key={item.id}
            id={`tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            aria-controls={`panel-${item.id}`}
            onClick={() => setTab(item.id)}
            className={cn("-mb-px border-b-2 py-3 text-[13px] font-semibold", tab === item.id ? "border-black" : "border-transparent text-muted-foreground hover:text-black")}
          >
            {item.label}
          </button>
        ))}
      </div>
      {tabs.map((item) => (
        <div key={item.id} id={`panel-${item.id}`} role="tabpanel" aria-labelledby={`tab-${item.id}`} hidden={tab !== item.id} className="py-5 text-[13px] leading-relaxed">
          {item.panel}
        </div>
      ))}
    </div>
  );
}
