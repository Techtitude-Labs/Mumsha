"use client";

import { useState } from "react";
import { BannerView } from "@/components/shop/banner-view";
import { BANNER_PLACEMENTS, type BannerPlacement } from "@/lib/constants";
import { api, useAction } from "./client";
import { ConfirmButton } from "./confirm-button";
import { ImageField } from "./image-upload";
import { Panel, dangerButton, field, outlineButton, primaryButton } from "./ui";

type Banner = {
  id: number;
  placement: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaHref: string;
  desktopImage: string;
  mobileImage: string;
  focus: number;
  sortOrder: number;
  isActive: boolean;
};

const BLANK: Omit<Banner, "id"> = {
  placement: "promo_season",
  title: "",
  subtitle: "",
  ctaText: "",
  ctaHref: "",
  desktopImage: "",
  mobileImage: "",
  focus: 50,
  sortOrder: 0,
  isActive: true,
};

function Preview({ banner }: { banner: Omit<Banner, "id"> }) {
  const [phone, setPhone] = useState(false);
  const tab = (on: boolean) => (on ? primaryButton : outlineButton);
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <span className="mr-auto text-sm font-semibold">Preview</span>
        <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)} className={tab(!phone)}>Desktop</button>
        <button type="button" aria-pressed={phone} onClick={() => setPhone(true)} className={tab(phone)}>Phone</button>
      </div>
      {banner.desktopImage ? (
        // Inert: the preview's links must not leave the form.
        <div inert className={phone ? "mx-auto w-[360px] max-w-full border" : "w-full border"}>
          <BannerView banner={banner} />
        </div>
      ) : (
        <p className="border border-dashed p-6 text-center text-sm text-muted-foreground">Upload a desktop picture to see the preview.</p>
      )}
    </div>
  );
}

function BannerForm({ banner, onDone }: { banner?: Banner; onDone: () => void }) {
  const { busy, run } = useAction();
  const [values, setValues] = useState<Omit<Banner, "id">>(banner ?? BLANK);
  const set = (patch: Partial<Banner>) => setValues((v) => ({ ...v, ...patch }));
  const placement = BANNER_PLACEMENTS.find((p) => p.value === values.placement);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    // Send only the form's fields, not timestamps that came with the row.
    const body = Object.fromEntries(Object.keys(BLANK).map((key) => [key, values[key as keyof typeof BLANK]]));
    const ok = await run(
      () => (banner ? api(`/api/admin/banners/${banner.id}`, "PATCH", body) : api("/api/admin/banners", "POST", body)),
      values.isActive ? "Banner published" : "Banner saved, not shown yet",
    );
    if (ok) onDone();
  }

  const text = (key: "title" | "subtitle" | "ctaText" | "ctaHref", label: string, max: number, placeholder = "") => (
    <label className="block text-sm font-semibold">
      {label}
      <input maxLength={max} value={values[key]} placeholder={placeholder} onChange={(e) => set({ [key]: e.target.value })} className={field} />
    </label>
  );

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Where it appears
          <select value={values.placement} onChange={(e) => set({ placement: e.target.value as BannerPlacement })} className={field}>
            {BANNER_PLACEMENTS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <span className="mt-1 block text-xs font-normal text-muted-foreground">{placement?.hint}</span>
        </label>
        <label className="block text-sm font-semibold">
          Display order (lowest first)
          <input type="number" min={0} max={1000} value={values.sortOrder} onChange={(e) => set({ sortOrder: Number(e.target.value) })} className={field} />
        </label>
        {text("title", "Title", 80)}
        {text("subtitle", "Subtitle (small line above the title)", 80)}
        {text("ctaText", "Button text", 40, "Shop now")}
        {text("ctaHref", "Button or banner link", 300, "/shop?category=custom-jerseys")}
        <ImageField label="Desktop picture" hint={`Required size: ${placement?.size ?? "1440 × 714 px"}. JPG, PNG or WebP, up to 4 MB. Keep text and key art away from the edges.`} value={values.desktopImage} onChange={(url) => set({ desktopImage: url })} />
        <ImageField label="Phone picture (optional)" hint={`Required size: ${placement?.phoneSize ?? "800 × 1000 px"}. Used on narrow screens only.`} value={values.mobileImage} onChange={(url) => set({ mobileImage: url })} />
        {!values.mobileImage && values.placement !== "category" && (
          <label className="block text-sm font-semibold">
            On phones keep in view: {values.focus < 34 ? "left" : values.focus > 66 ? "right" : "middle"}
            <input type="range" min={0} max={100} value={values.focus} onChange={(e) => set({ focus: Number(e.target.value) })} className="mt-2 block w-full accent-brand" />
          </label>
        )}
      </div>
      <Preview banner={values} />
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={values.isActive} onChange={(e) => set({ isActive: e.target.checked })} className="size-4 accent-brand" />
          Show on the website
        </label>
        <button type="submit" disabled={busy || !values.desktopImage} className={primaryButton}>{banner ? "Save changes" : "Add banner"}</button>
        <button type="button" onClick={onDone} className={outlineButton}>Cancel</button>
      </div>
    </form>
  );
}

export function BannerManager({ banners }: { banners: Banner[] }) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const { busy, run } = useAction();
  const close = () => setEditing(null);

  return (
    <div className="space-y-4">
      {editing === "new" ? (
        <Panel title="New banner">
          <BannerForm onDone={close} />
        </Panel>
      ) : (
        <button type="button" onClick={() => setEditing("new")} className={primaryButton}>Add banner</button>
      )}

      {BANNER_PLACEMENTS.map((placement) => {
        const rows = banners.filter((b) => b.placement === placement.value);
        return (
          <Panel key={placement.value} title={placement.label}>
            {rows.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No banner here{placement.value === "hero" ? ", so the hanging-jersey hero is shown" : ""}.
              </p>
            )}
            <ul className="divide-y">
              {rows.map((banner) => (
                <li key={banner.id} className="py-3 first:pt-0 last:pb-0">
                  {editing === banner.id ? (
                    <BannerForm banner={banner} onDone={close} />
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail */}
                      <img src={banner.desktopImage} alt="" className="h-16 w-32 border bg-muted object-cover" />
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="truncate font-semibold">{banner.title || "(no title)"}</p>
                        <p className="text-xs text-muted-foreground">
                          Order {banner.sortOrder} · {banner.isActive ? "Shown" : "Hidden"}
                        </p>
                      </div>
                      <button type="button" onClick={() => setEditing(banner.id)} className={outlineButton}>Edit</button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => api(`/api/admin/banners/${banner.id}`, "PATCH", { isActive: !banner.isActive }), banner.isActive ? "Banner hidden" : "Banner shown")}
                        className={outlineButton}
                      >
                        {banner.isActive ? "Hide" : "Show"}
                      </button>
                      <ConfirmButton
                        title="Delete banner?"
                        message="It will be removed from the website for good."
                        disabled={busy}
                        onConfirm={() => run(() => api(`/api/admin/banners/${banner.id}`, "DELETE"), "Banner deleted")}
                        className={dangerButton}
                      >
                        Delete
                      </ConfirmButton>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Panel>
        );
      })}
    </div>
  );
}
