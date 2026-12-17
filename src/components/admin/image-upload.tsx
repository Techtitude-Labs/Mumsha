"use client";

import { ImagePlus, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "./client";
import { dangerButton, outlineButton } from "./ui";

export type Uploaded = { url: string; publicId: string | null };

export function UploadButton({
  onUpload,
  multiple,
  label = "Upload image",
  limit,
}: {
  onUpload: (image: Uploaded) => void;
  multiple?: boolean;
  label?: string;
  /** The most files to take from one selection. */
  limit?: number;
}) {
  const [busy, setBusy] = useState(false);

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const selected = Array.from(input.files ?? []);
    const files = selected.slice(0, limit);
    if (files.length < selected.length) toast.error(`Only ${files.length} more can be added, so the rest were skipped`);
    setBusy(true);
    for (const file of files) {
      try {
        const body = new FormData();
        body.append("file", file);
        onUpload(await api<Uploaded>("/api/admin/uploads", "POST", body));
      } catch (error) {
        toast.error(`${file.name}: ${error instanceof Error ? error.message : "upload failed"}`);
      }
    }
    input.value = "";
    setBusy(false);
  }

  return (
    <label className={`${outlineButton} cursor-pointer focus-within:ring-2 focus-within:ring-brand`}>
      {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
      {busy ? "Uploading" : label}
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} disabled={busy} onChange={upload} className="sr-only" />
    </label>
  );
}

/** One optional picture, such as a logo or category tile. */
export function ImageField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
}) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-1 flex flex-wrap items-center gap-3">
        {value && (
          // eslint-disable-next-line @next/next/no-img-element -- admin preview
          <img src={value} alt="" className="h-16 w-24 border bg-muted object-contain" />
        )}
        <UploadButton onUpload={(image) => onChange(image.url)} />
        {value && (
          <button type="button" onClick={() => onChange("")} className={dangerButton}>
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
