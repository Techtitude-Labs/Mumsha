"use client";

import { ArrowLeft, ArrowRight, Loader2, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  GENDERS,
  GENDER_LABELS,
  KIT_TYPES,
  KIT_TYPE_LABELS,
  MAX_PRODUCT_IMAGES,
  SIZE_OPTIONS,
  type Gender,
  type KitType,
} from "@/lib/constants";
import type { FabricPricing } from "@/lib/bulk-pricing";
import { api } from "./client";
import { ConfirmButton } from "./confirm-button";
import { ImageField, UploadButton } from "./image-upload";
import { field, outlineButton, Panel, primaryButton } from "./ui";

type ImageRow = { url: string; publicId: string | null; alt: string };

type SizeRow = {
  key: number;
  id?: number;
  size: string;
  priceAdjustment: string;
};

export type ProductFormValues = {
  id?: number;
  name: string;
  team: string;
  categoryId: number | "";
  league: string;
  gender: Gender;
  kitType: KitType | "";
  rail: { front: string; back: string; side: string };
  description: string;
  price: string;
  discountPrice: string;
  colors: string;
  /** One per line. */
  features: string;
  /** One "Name: value" per line. */
  specifications: string;
  isFeatured: boolean;
  isPopular: boolean;
  isCurrentSeason: boolean;
  isActive: boolean;
  images: ImageRow[];
  sizes: SizeRow[];
  fabrics: string[];
};

const newSize = (key: number, size: string): SizeRow => ({
  key,
  size,
  priceAdjustment: "0",
});

const EMPTY: ProductFormValues = {
  name: "",
  team: "",
  categoryId: "",
  league: "",
  gender: "unisex",
  kitType: "",
  rail: { front: "", back: "", side: "" },
  description: "",
  price: "",
  discountPrice: "",
  colors: "",
  features: "",
  specifications: "",
  isFeatured: false,
  isPopular: false,
  isCurrentSeason: false,
  isActive: true,
  images: [],
  sizes: ["S", "M", "L", "XL"].map((size, i) => newSize(i + 1, size)),
  fabrics: [],
};

const lines = (text: string) => text.split(String.fromCharCode(10)).map((line) => line.trim()).filter(Boolean);

const RAIL_SLOTS = [
  ["front", "Front"],
  ["back", "Back"],
  ["side", "Side"],
] as const;

const FLAGS = [
  ["isActive", "Visible in shop"],
  ["isFeatured", "Featured"],
  ["isPopular", "Fans favourite"],
  ["isCurrentSeason", "Current season"],
] as const;

export function ProductForm({
  categories,
  leagues,
  fabrics: fabricOptions,
  initial = EMPTY,
}: {
  categories: { id: number; name: string }[];
  leagues: { slug: string; name: string }[];
  fabrics: FabricPricing[];
  initial?: ProductFormValues;
}) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState("");

  const set = <K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) =>
    setValues((v) => ({ ...v, [key]: value }));
  const setSize = (key: number, patch: Partial<SizeRow>) =>
    setValues((v) => ({ ...v, sizes: v.sizes.map((s) => (s.key === key ? { ...s, ...patch } : s)) }));

  function addSize() {
    setValues((v) => {
      const used = new Set(v.sizes.map((s) => s.size));
      const key = Math.max(0, ...v.sizes.map((s) => s.key)) + 1;
      return { ...v, sizes: [...v.sizes, newSize(key, SIZE_OPTIONS.find((o) => !used.has(o)) ?? "")] };
    });
  }

  const hasFabrics = values.fabrics.length > 0;
  // The shop needs one base price on file; with fabrics it is the lowest bulk price set for them.
  const fabricPrices = fabricOptions
    .filter((f) => values.fabrics.includes(f.name))
    .flatMap((f) => f.tiers.map((t) => t.priceFrom))
    .filter((p) => p > 0);
  const lowestFabricPrice = fabricPrices.length ? Math.min(...fabricPrices) : Number(values.price) || 1;
  const toggleFabric = (name: string) =>
    setValues((v) => ({ ...v, fabrics: v.fabrics.includes(name) ? v.fabrics.filter((f) => f !== name) : [...v.fabrics, name] }));

  function moveImage(index: number, by: -1 | 1) {
    const images = [...values.images];
    [images[index], images[index + by]] = [images[index + by], images[index]];
    set("images", images);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setErrors("");
    if (values.categoryId === "") return setErrors("Choose a category.");
    const specifications = lines(values.specifications).map((line) => {
      const colon = line.indexOf(":");
      return { label: line.slice(0, Math.max(colon, 0)).trim(), value: line.slice(colon + 1).trim() };
    });
    if (specifications.some((spec) => !spec.label || !spec.value)) {
      return setErrors('Write each specification as "Name: value", for example "Material: Polyester".');
    }
    const payload = {
      name: values.name,
      team: values.team,
      categoryId: values.categoryId,
      league: values.league || null,
      gender: values.gender,
      kitType: values.kitType || null,
      railFrontUrl: values.rail.front || null,
      railBackUrl: values.rail.back || null,
      railSideUrl: values.rail.side || null,
      description: values.description,
      // Fabric-priced products have no single price: the lowest fabric price stands in.
      price: hasFabrics ? lowestFabricPrice : Number(values.price),
      discountPrice: hasFabrics || !values.discountPrice ? null : Number(values.discountPrice),
      colors: [...new Set(values.colors.split(",").map((c) => c.trim()).filter(Boolean))],
      features: lines(values.features),
      specifications,
      fabrics: values.fabrics,
      isFeatured: values.isFeatured,
      isPopular: values.isPopular,
      isCurrentSeason: values.isCurrentSeason,
      isActive: values.isActive,
      images: values.images,
      sizes: values.sizes.map((s) => ({
        id: s.id,
        size: s.size,
        priceAdjustment: Number(s.priceAdjustment || 0),
      })),
    };

    setBusy(true);
    try {
      if (values.id) await api(`/api/products/${values.id}`, "PATCH", payload);
      else await api("/api/products", "POST", payload);
      toast.success(values.id ? "Product saved" : "Product added");
      router.push("/admin/products");
      router.refresh();
    } catch (error) {
      setErrors(error instanceof Error ? error.message : "Could not save");
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api(`/api/products/${values.id}`, "DELETE");
      toast.success("Product deleted");
      router.push("/admin/products");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete");
      setBusy(false);
    }
  }

  const text = (key: "name" | "team", label: string, max: number) => (
    <label className="block text-sm font-semibold">
      {label}
      <input required minLength={2} maxLength={max} value={values[key]} onChange={(e) => set(key, e.target.value)} className={field} />
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      <Panel title="Details">
        <div className="grid gap-4 sm:grid-cols-2">
          {text("name", "Product name", 120)}
          {text("team", "Team or country", 80)}
          <label className="block text-sm font-semibold">
            Category
            <select required value={values.categoryId} onChange={(e) => set("categoryId", e.target.value ? Number(e.target.value) : "")} className={field}>
              <option value="">Choose…</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            League (optional)
            <select value={values.league} onChange={(e) => set("league", e.target.value)} className={field}>
              <option value="">None</option>
              {leagues.map((l) => (
                <option key={l.slug} value={l.slug}>{l.name}</option>
              ))}
              {/* A league since taken off the home page stays on the product until changed. */}
              {values.league && !leagues.some((l) => l.slug === values.league) && <option value={values.league}>{values.league}</option>}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Fits
            <select value={values.gender} onChange={(e) => set("gender", e.target.value as Gender)} className={field}>
              {GENDERS.map((g) => (
                <option key={g} value={g}>{GENDER_LABELS[g]}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Kit type (optional)
            <select value={values.kitType} onChange={(e) => set("kitType", e.target.value as KitType | "")} className={field}>
              <option value="">None</option>
              {KIT_TYPES.map((k) => (
                <option key={k} value={k}>{KIT_TYPE_LABELS[k]}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold sm:col-span-2">
            Description
            <textarea rows={4} maxLength={3000} value={values.description} onChange={(e) => set("description", e.target.value)} className={field} />
          </label>
          <label className="block text-sm font-semibold sm:col-span-2">
            Colours (optional, separated by commas)
            <input value={values.colors} onChange={(e) => set("colors", e.target.value)} placeholder="Red, Blue" className={field} />
          </label>
          <label className="block text-sm font-semibold">
            Features (one per line)
            <textarea rows={4} value={values.features} onChange={(e) => set("features", e.target.value)} placeholder="Breathable, quick-dry fabric" className={field} />
          </label>
          <label className="block text-sm font-semibold">
            Specifications (one per line, as Name: value)
            <textarea rows={4} value={values.specifications} onChange={(e) => set("specifications", e.target.value)} placeholder="Material: Polyester" className={field} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-5">
          {FLAGS.map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={values[key]} onChange={(e) => set(key, e.target.checked)} className="size-4 accent-brand" />
              {label}
            </label>
          ))}
        </div>
      </Panel>

      {!hasFabrics && <Panel title="Price (whole rupees)">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Price (LKR)
            <input required={!hasFabrics} type="number" min={1} step={1} value={values.price} onChange={(e) => set("price", e.target.value)} className={field} />
          </label>
          <label className="block text-sm font-semibold">
            Discounted price (LKR, leave empty for none)
            <input type="number" min={1} step={1} value={values.discountPrice} onChange={(e) => set("discountPrice", e.target.value)} className={field} />
          </label>
        </div>
      </Panel>}

      <Panel title="Fabric (optional)">
        <p className="mb-3 text-xs text-muted-foreground">
          Choose the fabrics this product comes in. Customers pick one on the product page and see its bulk prices by quantity. Add or change fabrics and their prices on the{" "}
          <Link href="/admin/bulk-pricing" className="font-semibold underline">Bulk Pricing</Link> page. When fabrics are chosen, they replace the single price below.
        </p>
        {fabricOptions.length === 0 ? (
          <p className="text-sm">No fabrics yet. Add them on the Bulk Pricing page first.</p>
        ) : (
          <div className="flex flex-wrap gap-5">
            {fabricOptions.map((f) => (
              <label key={f.name} className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={values.fabrics.includes(f.name)} onChange={() => toggleFabric(f.name)} className="size-4 accent-brand" />
                {f.name}
              </label>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Photos">
        <p className="mb-3 text-xs text-muted-foreground">Add up to {MAX_PRODUCT_IMAGES} photos. The first one is the main one. JPG, PNG or WebP up to 4 MB, ideally slightly taller than wide.</p>
        <ul className="mb-3 flex flex-wrap gap-3">
          {values.images.map((image, index) => (
            <li key={image.url} className="w-28">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
              <img src={image.url} alt={`Photo ${index + 1}`} className="aspect-square w-full border bg-muted object-cover" />
              <div className="mt-1 flex justify-between">
                <button type="button" className="p-1 disabled:opacity-30" disabled={index === 0} onClick={() => moveImage(index, -1)} aria-label="Move earlier"><ArrowLeft className="size-4" /></button>
                <button type="button" className="p-1 text-destructive" onClick={() => set("images", values.images.filter((_, i) => i !== index))} aria-label="Remove photo"><X className="size-4" /></button>
                <button type="button" className="p-1 disabled:opacity-30" disabled={index === values.images.length - 1} onClick={() => moveImage(index, 1)} aria-label="Move later"><ArrowRight className="size-4" /></button>
              </div>
            </li>
          ))}
        </ul>
        <p className="mb-2 text-xs text-muted-foreground">
          Required size: 1000 × 1200 px (5:6 portrait). JPG, PNG or WebP, up to 4 MB each. The first photo is the main one.
        </p>
        {values.images.length < MAX_PRODUCT_IMAGES && (
          <UploadButton
            multiple
            label={`Add photos (${values.images.length}/${MAX_PRODUCT_IMAGES})`}
            limit={MAX_PRODUCT_IMAGES - values.images.length}
            onUpload={(image) => setValues((v) => ({ ...v, images: [...v.images, { ...image, alt: "" }].slice(0, MAX_PRODUCT_IMAGES) }))}
          />
        )}
      </Panel>

      <Panel title="Homepage clothing rail (optional)">
        <p className="mb-3 text-xs text-muted-foreground">
          Not shown at the moment: the homepage rail uses a fixed set of jersey pictures. Cut-outs saved here are kept. Use PNG or WebP pictures with the background removed.
          Use the same size and framing for each, ideally 800 × 1240 px (200 × 310 shape). Back and side are optional; without a side picture the front is shown turned away.
        </p>
        <div className="flex flex-wrap gap-6">
          {RAIL_SLOTS.map(([key, label]) => (
            <ImageField
              key={key}
              label={label}
              value={values.rail[key]}
              onChange={(url) => setValues((v) => ({ ...v, rail: { ...v.rail, [key]: url } }))}
            />
          ))}
        </div>
      </Panel>

      <Panel title="Sizes">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[20rem] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase">
                <th className="pr-2 pb-2">Size</th>
                <th className="pr-2 pb-2">Extra price (LKR)</th>
                <th className="pb-2"><span className="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              {values.sizes.map((row) => (
                <tr key={row.key} className="align-top">
                  <td className="pr-2 pb-2">
                    <input required maxLength={20} list="size-options" aria-label="Size" value={row.size} onChange={(e) => setSize(row.key, { size: e.target.value })} className={field} />
                  </td>
                  <td className="pr-2 pb-2">
                    <input type="number" min={0} aria-label="Extra price" value={row.priceAdjustment} onChange={(e) => setSize(row.key, { priceAdjustment: e.target.value })} className={field} />
                  </td>
                  <td className="pb-2">
                    <button type="button" className="mt-2 p-1 text-destructive disabled:opacity-30" disabled={values.sizes.length === 1} onClick={() => set("sizes", values.sizes.filter((s) => s.key !== row.key))} aria-label={`Remove size ${row.size}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <datalist id="size-options">
          {SIZE_OPTIONS.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <button type="button" onClick={addSize} className={outlineButton}>
          <Plus className="size-4" /> Add size
        </button>
      </Panel>

      {errors && (
        <p role="alert" className="border border-destructive bg-destructive/5 p-3 text-sm font-semibold text-destructive">
          {errors}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {values.id ? "Save changes" : "Add product"}
        </button>
        <Link href="/admin/products" className={outlineButton}>Cancel</Link>
        {values.id && (
          <ConfirmButton title="Delete product?" message={`"${values.name}" will leave the shop. Past bulk requests keep their details.`} onConfirm={remove} disabled={busy} className={`${outlineButton} ml-auto text-destructive`}>
            <Trash2 className="size-4" /> Delete product
          </ConfirmButton>
        )}
      </div>
    </form>
  );
}
