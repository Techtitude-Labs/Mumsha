"use client";

import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import { toggleSaved, useSaved } from "./saved-store";

export function SaveButton({ productId, name, className }: { productId: number; name: string; className?: string }) {
  const saved = useSaved().includes(productId);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved` : `Save ${name}`}
      onClick={() => toggleSaved(productId)}
      className={cn("flex size-9 items-center justify-center rounded-full transition-transform hover:scale-110", className)}
    >
      <Heart className={cn("size-5", saved && "fill-brand text-brand")} strokeWidth={1.6} />
    </button>
  );
}
