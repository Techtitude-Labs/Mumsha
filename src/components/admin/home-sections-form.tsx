"use client";

import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useState } from "react";
import { HOME_SECTIONS, MAX_SECTION_PRODUCTS, type HomeSectionKey, type HomeSections } from "@/lib/home-sections";
import { api, useAction } from "./client";
import { dangerButton, field, Panel, primaryButton, smallButton } from "./ui";

export type PickableProduct = { id: number; name: string; image: string | null; isActive: boolean };

export function HomeSectionsForm({ initial, products }: { initial: HomeSections; products: PickableProduct[] }) {
  const { busy, run } = useAction();
  const byId = new Map(products.map((p) => [p.id, p]));
  // Deleted products drop out of the lists.
  const [sections, setSections] = useState<HomeSections>(() => {
    const next = { ...initial };
    for (const { key } of HOME_SECTIONS) next[key] = initial[key].filter((id) => byId.has(id));
    return next;
  });

  const change = (key: HomeSectionKey, ids: (all: number[]) => number[]) =>
    setSections((s) => ({ ...s, [key]: ids(s[key]) }));
  const move = (key: HomeSectionKey, from: number, to: number) =>
    change(key, (ids) => {
      const next = [...ids];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => api("/api/admin/settings", "PATCH", { homeSections: sections }), "Home page saved");
      }}
      className="space-y-4"
    >
      <p className="text-sm text-muted-foreground">
        Choose the products for each row of the home page. Position 1 is the first on the left. A row with nothing chosen fills itself automatically.
      </p>
      {HOME_SECTIONS.map(({ key, title, auto }) => {
        const ids = sections[key];
        return (
          <Panel key={key} title={title}>
            {ids.length === 0 ? (
              <p className="mb-3 text-sm">Automatic: {auto}.</p>
            ) : (
              <ol className="mb-3 space-y-2">
                {ids.map((id, i) => {
                  const product = byId.get(id)!;
                  return (
                    <li key={id} className="flex flex-wrap items-center gap-3 border p-2">
                      <select value={i} onChange={(e) => move(key, i, Number(e.target.value))} aria-label={`Position of ${product.name}`} className={`${field} mt-0 w-auto`}>
                        {ids.map((_, n) => (
                          <option key={n} value={n}>{n + 1}</option>
                        ))}
                      </select>
                      {product.image ? (
                        // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail
                        <img src={product.image} alt="" className="size-12 bg-muted object-cover" />
                      ) : (
                        <span className="size-12 bg-muted" />
                      )}
                      <span className="min-w-40 flex-1 text-sm font-semibold">
                        {product.name}
                        {!product.isActive && <span className="block text-xs font-normal text-muted-foreground">Hidden, so it does not show in the shop</span>}
                      </span>
                      <span className="flex gap-2">
                        <button type="button" onClick={() => move(key, i, i - 1)} disabled={i === 0} aria-label={`Move ${product.name} earlier`} className={smallButton}>
                          <ArrowUp className="size-3.5" />
                        </button>
                        <button type="button" onClick={() => move(key, i, i + 1)} disabled={i === ids.length - 1} aria-label={`Move ${product.name} later`} className={smallButton}>
                          <ArrowDown className="size-3.5" />
                        </button>
                        <button type="button" onClick={() => change(key, (all) => all.filter((other) => other !== id))} aria-label={`Remove ${product.name}`} className={dangerButton}>
                          <Trash2 className="size-3.5" />
                        </button>
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
            <select
              value=""
              onChange={(e) => {
                const id = Number(e.target.value);
                if (id) change(key, (all) => [...all, id]);
              }}
              disabled={ids.length >= MAX_SECTION_PRODUCTS}
              aria-label={`Add a product to ${title}`}
              className={`${field} mt-0 max-w-md`}
            >
              <option value="">{ids.length >= MAX_SECTION_PRODUCTS ? `This row is full (${MAX_SECTION_PRODUCTS})` : "Add a product…"}</option>
              {products.filter((p) => !ids.includes(p.id)).map((p) => (
                <option key={p.id} value={p.id}>{p.name}{p.isActive ? "" : " (hidden)"}</option>
              ))}
            </select>
          </Panel>
        );
      })}
      <button type="submit" disabled={busy} className={primaryButton}>Save home page</button>
    </form>
  );
}
