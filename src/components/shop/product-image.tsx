import Image from "next/image";
import { cn } from "@/lib/utils";

/** Fills its (positioned) parent. SVG artwork is served as-is; photos are optimised. */
export function ProductImage({
  src,
  alt,
  sizes = "(min-width: 1024px) 25vw, 50vw",
  priority,
  className,
  quality,
}: {
  src: string | null | undefined;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  quality?: 75 | 90;
}) {
  if (!src) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-muted text-xs text-muted-foreground uppercase">
        No photo yet
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      quality={quality}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      unoptimized={src.endsWith(".svg") || src.startsWith("/uploads/")}
      className={cn("object-cover", className)}
    />
  );
}
