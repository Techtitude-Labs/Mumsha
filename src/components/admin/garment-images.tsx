"use client";

import { useEffect, useState } from "react";
import { UploadButton } from "./image-upload";
import { Panel, dangerButton } from "./ui";

const WIDTH = 1200;
const HEIGHT = 800;

type Info = { bytes: number; width: number; height: number };

/** File size and dimensions of the picture as it is stored now. */
function ImageInfo({ url }: { url: string }) {
  const [info, setInfo] = useState<Info | "error" | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const response = await fetch(url);
      if (!response.ok) throw new Error("not found");
      const blob = await response.blob();
      const bitmap = await createImageBitmap(blob);
      if (active) setInfo({ bytes: blob.size, width: bitmap.width, height: bitmap.height });
      bitmap.close();
    }
    load().catch(() => active && setInfo("error"));
    return () => {
      active = false;
    };
  }, [url]);

  if (info === null) return <p className="text-xs text-muted-foreground">Checking size…</p>;
  if (info === "error") return <p className="text-xs text-destructive">Could not read this picture</p>;

  const wrongShape = Math.abs(info.width / info.height - WIDTH / HEIGHT) > 0.02;
  return (
    <div className="text-xs">
      <p>
        {(info.bytes / 1024 / 1024).toFixed(2)} MB ({Math.max(1, Math.round(info.bytes / 1024))} KB)
      </p>
      <p>
        {info.width} × {info.height} px
      </p>
      {wrongShape && <p className="text-amber-700">Not 3:2, so the edges will be cropped</p>}
      {info.width < WIDTH && <p className="text-amber-700">Small, so it may look blurry</p>}
    </div>
  );
}

export function GarmentImages({ images, onChange }: { images: string[]; onChange: (index: number, url: string) => void }) {
  return (
    <Panel title="About Us gallery">
      <p className="mb-3 text-xs text-muted-foreground">
        Required size: {WIDTH} × {HEIGHT} px (3:2 landscape). JPG, PNG or WebP, up to 4 MB each. The first picture is shown largest and empty slots are hidden. Press Save settings after making changes.
      </p>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {images.map((url, i) => (
          <li key={i} className="flex flex-col gap-1">
            <p className="text-sm font-semibold">Picture {i + 1}</p>
            {url ? (
              // eslint-disable-next-line @next/next/no-img-element -- admin preview
              <img src={url} alt={`Garment picture ${i + 1}`} className="aspect-[3/2] w-full border bg-muted object-cover" />
            ) : (
              <div className="flex aspect-[3/2] w-full items-center justify-center border border-dashed text-xs text-muted-foreground">Empty</div>
            )}
            <div className="min-h-24 flex-1">{url && <ImageInfo key={url} url={url} />}</div>
            <div className="mt-1 flex flex-col gap-1 [&>*]:w-full [&>*]:justify-center">
              <UploadButton label={url ? "Replace" : "Upload"} onUpload={(image) => onChange(i, image.url)} />
              {url ? (
                <button type="button" onClick={() => onChange(i, "")} className={dangerButton}>
                  Remove
                </button>
              ) : (
                <div aria-hidden className="h-9" />
              )}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
