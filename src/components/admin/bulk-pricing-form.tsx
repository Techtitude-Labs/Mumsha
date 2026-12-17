"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { MAX_TIERS, type BulkTier } from "@/lib/bulk-pricing";
import { api, useAction } from "./client";
import { dangerButton, field, Panel, primaryButton, smallButton } from "./ui";

type Row = Record<keyof BulkTier, string> & { key: number };

const show = (value: number) => (value ? String(value) : "");

export function BulkPricingForm({ initial, currency }: { initial: BulkTier[]; currency: string }) {
  const { busy, run } = useAction();
  const [rows, setRows] = useState<Row[]>(() =>
    initial.map((t, key) => ({ key, minQty: show(t.minQty), maxQty: show(t.maxQty), priceFrom: show(t.priceFrom), priceTo: show(t.priceTo) })),
  );
  const nextKey = useRef(initial.length);

  const set = (key: number, name: keyof BulkTier, value: string) => setRows((all) => all.map((row) => (row.key === key ? { ...row, [name]: value } : row)));

  function add() {
    const end = Number(rows.at(-1)?.maxQty);
    const key = nextKey.current++;
    setRows((all) => [...all, { key, minQty: end ? String(end + 1) : "", maxQty: "", priceFrom: "", priceTo: "" }]);
  }

  const input = (row: Row, name: keyof BulkTier, label: string, placeholder: string, required = false) => (
    <label className="block text-sm font-semibold">
      {label}
      <input type="number" min={1} step={1} inputMode="numeric" required={required} value={row[name]} placeholder={placeholder} onChange={(e) => set(row.key, name, e.target.value)} className={field} />
    </label>
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const bulkPricing = rows.map((r) => ({ minQty: Number(r.minQty), maxQty: Number(r.maxQty), priceFrom: Number(r.priceFrom), priceTo: Number(r.priceTo) }));
        run(() => api("/api/admin/settings", "PATCH", { bulkPricing }), "Bulk pricing saved");
      }}
      className="space-y-4"
    >
      <Panel title="Price by order quantity">
        <p className="mb-4 text-sm text-muted-foreground">
          Add a price range per piece for each order size. Customers see these on every product page and in the bulk order form, marked as a guide with the final price to be discussed. With no ranges, each product shows its own price.
        </p>
        <div className="space-y-3">
          {rows.map((row) => (
            <div key={row.key} className="grid grid-cols-2 items-end gap-3 border p-3 sm:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
              {input(row, "minQty", "From pieces", "10", true)}
              {input(row, "maxQty", "To pieces", "and above")}
              {input(row, "priceFrom", `Lowest ${currency}`, "discuss")}
              {input(row, "priceTo", `Highest ${currency}`, "optional")}
              <button type="button" onClick={() => setRows((all) => all.filter((r) => r.key !== row.key))} className={dangerButton}>
                <Trash2 className="size-3.5" /> Remove
              </button>
            </div>
          ))}
          {rows.length === 0 && <p className="text-sm">No price ranges yet.</p>}
        </div>
        <button type="button" onClick={add} disabled={rows.length >= MAX_TIERS} className={`${smallButton} mt-3`}>
          <Plus className="size-3.5" /> Add price range
        </button>
      </Panel>
      <button type="submit" disabled={busy} className={primaryButton}>Save bulk pricing</button>
    </form>
  );
}
