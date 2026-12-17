"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { usesLightHeader } from "./header-theme";

export function AnnouncementBar({ text }: { text: string }) {
  const light = usesLightHeader(usePathname());
  const [closed, setClosed] = useState(false);
  if (!text || closed) return null;

  return (
    <div className={cn("relative border-b border-white bg-black px-9 py-1.5 text-center text-xs text-white", light ? "font-shop" : "font-condensed")}>
      <Link href="/shop">{text}</Link>
      <button type="button" onClick={() => setClosed(true)} aria-label="Close announcement" className="absolute top-1/2 right-2 -translate-y-1/2 p-1">
        <X className="size-3.5" />
      </button>
    </div>
  );
}
