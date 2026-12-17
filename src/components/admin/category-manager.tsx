"use client";

import { useState } from "react";
import { api, useAction } from "./client";
import { ConfirmButton } from "./confirm-button";
import { ImageField } from "./image-upload";
import { Panel, dangerButton, field, outlineButton, primaryButton } from "./ui";

type Category = {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
};

function CategoryForm({ category }: { category?: Category }) {
  const { busy, run } = useAction();
  const blank = { name: "", slug: "", description: "", imageUrl: "", sortOrder: 0, isActive: true };
  const start = category
    ? {
        name: category.name,
        slug: category.slug,
        description: category.description,
        imageUrl: category.imageUrl ?? "",
        sortOrder: category.sortOrder,
        isActive: category.isActive,
      }
    : blank;
  const [values, setValues] = useState(start);
  const set = (patch: Partial<typeof blank>) => setValues((v) => ({ ...v, ...patch }));

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const ok = await run(
      () =>
        category
          ? api(`/api/categories/${category.id}`, "PATCH", values)
          : api("/api/categories", "POST", values),
      category ? "Category saved" : "Category added",
    );
    if (ok && !category) setValues(blank);
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[2fr_2fr_1fr]">
        <label className="text-sm font-semibold">
          Name
          <input required minLength={2} maxLength={60} value={values.name} onChange={(e) => set({ name: e.target.value })} className={field} />
        </label>
        <label className="text-sm font-semibold">
          Web address
          <input value={values.slug} pattern="[a-z0-9\-]{2,60}" placeholder="made from the name" onChange={(e) => set({ slug: e.target.value })} className={field} />
        </label>
        <label className="text-sm font-semibold">
          Order
          <input type="number" min={0} value={values.sortOrder} onChange={(e) => set({ sortOrder: Number(e.target.value) })} className={field} />
        </label>
      </div>
      <label className="block text-sm font-semibold">
        Description (shown above this category in the shop)
        <textarea rows={2} maxLength={300} value={values.description} onChange={(e) => set({ description: e.target.value })} className={field} />
      </label>
      <ImageField label="Category picture" hint="Required size: 400 × 400 px (square). Shown above this category in the shop." value={values.imageUrl} onChange={(imageUrl) => set({ imageUrl })} />
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={values.isActive} onChange={(e) => set({ isActive: e.target.checked })} className="size-4 accent-brand" />
          Visible in shop
        </label>
        <button type="submit" disabled={busy} className={category ? outlineButton : primaryButton}>
          {category ? "Save" : "Add category"}
        </button>
        {category && (
          <>
            <span className="text-xs text-muted-foreground">{category.productCount} product(s)</span>
            <ConfirmButton
              title="Delete category?"
              message={`"${category.name}" will be removed from the shop.`}
              disabled={busy || category.productCount > 0}
              onConfirm={() => run(() => api(`/api/categories/${category.id}`, "DELETE"), "Category deleted")}
              className={`${dangerButton} ml-auto`}
            >
              Delete
            </ConfirmButton>
          </>
        )}
      </div>
    </form>
  );
}

export function CategoryManager({ categories }: { categories: Category[] }) {
  return (
    <div className="space-y-4">
      <Panel title="New category">
        <CategoryForm />
      </Panel>
      {categories.map((category) => (
        <Panel key={category.id}>
          <CategoryForm category={category} />
        </Panel>
      ))}
    </div>
  );
}
