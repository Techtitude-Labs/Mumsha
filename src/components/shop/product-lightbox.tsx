"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { flushSync } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProductImage } from "./product-image";

const control = "absolute z-10 flex size-11 cursor-pointer items-center justify-center border border-neutral-200 bg-white/90 text-neutral-900 shadow hover:bg-white";

/** Full-screen view of one picture. Click or tap it to zoom in, then move the mouse (or drag a finger) to look around. */
export function ProductLightbox({
  images,
  index,
  onShow,
  onClose,
}: {
  images: { url: string; alt: string }[];
  index: number;
  onShow: (i: number) => void;
  onClose: () => void;
}) {
  const [zoomed, setZoomed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const image = images[index];

  useEffect(() => {
    dialogRef.current?.showModal();
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
    };
  }, []);

  /** Scrolls the zoomed picture so the part under the pointer is in view. */
  const lookAt = (x: number, y: number) => {
    const view = viewRef.current;
    if (!view) return;
    const box = view.getBoundingClientRect();
    view.scrollTo({
      left: ((x - box.left) / box.width) * (view.scrollWidth - view.clientWidth),
      top: ((y - box.top) / box.height) * (view.scrollHeight - view.clientHeight),
    });
  };

  const toggleZoom = (event: MouseEvent) => {
    flushSync(() => setZoomed(!zoomed));
    if (zoomed) return;
    // A keyboard "click" has no pointer position, so zoom into the middle.
    const box = viewRef.current!.getBoundingClientRect();
    if (event.detail === 0) lookAt(box.left + box.width / 2, box.top + box.height / 2);
    else lookAt(event.clientX, event.clientY);
  };

  const step = (by: number) => {
    setZoomed(false);
    onShow((index + by + images.length) % images.length);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (images.length < 2) return;
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onKeyDown={onKeyDown}
      aria-label={image.alt}
      className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none bg-white p-0"
    >
      <div ref={viewRef} className="no-scrollbar h-full w-full overflow-auto overscroll-contain">
        <button
          type="button"
          onClick={toggleZoom}
          onPointerMove={(event: PointerEvent) => {
            if (zoomed && event.pointerType === "mouse") lookAt(event.clientX, event.clientY);
          }}
          aria-label={zoomed ? "Zoom out" : "Zoom in"}
          className={cn("relative block", zoomed ? "h-[250%] w-[250%] cursor-zoom-out" : "h-full w-full cursor-zoom-in")}
        >
          <ProductImage src={image.url} alt={image.alt} sizes={zoomed ? "250vw" : "100vw"} quality={90} priority className="object-contain" />
        </button>
      </div>

      <button type="button" onClick={onClose} aria-label="Close" className={cn(control, "right-3 top-3")}>
        <X className="size-5" />
      </button>
      {images.length > 1 && (
        <>
          <button type="button" onClick={() => step(-1)} aria-label="Previous picture" className={cn(control, "bottom-4 left-3 size-9 lg:bottom-auto lg:top-1/2 lg:size-11 lg:-translate-y-1/2")}>
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next picture" className={cn(control, "bottom-4 right-3 size-9 lg:bottom-auto lg:top-1/2 lg:size-11 lg:-translate-y-1/2")}>
            <ChevronRight className="size-5" />
          </button>
        </>
      )}
    </dialog>
  );
}
