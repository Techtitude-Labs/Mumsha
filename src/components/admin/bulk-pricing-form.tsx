"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { MAX_FABRICS, MAX_TIERS, type BulkTier, type FabricPricing } from "@/lib/bulk-pricing";
import { api, useAction } from "./client";
import { dangerButton, field, Panel, primaryButton, smallButton } from "./ui";

type Row = Record<keyof BulkTier, string> & { key: number };
type FabricRow = { key: number; name: string; rows: Row[] };

const show = (value: number) => (value ? String(value) : "");
const toRows = (tiers: BulkTier[], start = 0): Row[] =>
  tiers.map((t, i) => ({ key: start + i, minQty: show(t.minQty), maxQty: show(t.maxQty), priceFrom: show(t.priceFrom), priceTo: show(t.priceTo) }));
const toTiers = (rows: Row[]) =>
  rows.map((r) => ({ minQty: Number(r.minQty), maxQty: Number(r.maxQty), priceFrom: Number(r.priceFrom), priceTo: Number(r.priceTo) }));

/** Quantity ranges with a price range each. */
function TierRows({ rows, onChange, currency }: { rows: Row[]; onChange: (rows: Row[]) => void; currency: string }) {
  const nextKey = useRef(Math.max(-1, ...rows.map((r) => r.key)) + 1);
  const set = (key: number, name: keyof BulkTier, value: string) => onChange(rows.map((row) => (row.key === key ? { ...row, [name]: value } : row)));

  function add() {
    const end = Number(rows.at(-1)?.maxQty);
    onChange([...rows, { key: nextKey.current++, minQty: end ? String(end + 1) : "", maxQty: "", priceFrom: "", priceTo: "" }]);
  }

  const input = (row: Row, name: keyof BulkTier, label: string, placeholder: string, required = false) => (
    <label className="block text-sm font-semibold">
      {label}
      <input type="number" min={1} step={1} inputMode="numeric" required={required} value={row[name]} placeholder={placeholder} onChange={(e) => set(row.key, name, e.target.value)} className={field} />
    </label>
  );

  return (
    <>
      <div className="space-y-3">
        {rows.map((row) => (
          <div key={row.key} className="grid grid-cols-2 items-end gap-3 border p-3 sm:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
            {input(row, "minQty", "From pieces", "10", true)}
            {input(row, "maxQty", "To pieces", "and above")}
            {input(row, "priceFrom", `Lowest ${currency}`, "discuss")}
            {input(row, "priceTo", `Highest ${currency}`, "optional")}
            <button type="button" onClick={() => onChange(rows.filter((r) => r.key !== row.key))} className={dangerButton}>
              <Trash2 className="size-3.5" /> Remove
            </button>
          </div>
        ))}
        {rows.length === 0 && <p className="text-sm">No price ranges yet.</p>}
      </div>
      <button type="button" onClick={add} disabled={rows.length >= MAX_TIERS} className={`${smallButton} mt-3`}>
        <Plus className="size-3.5" /> Add price range
      </button>
    </>
  );
}

export function BulkPricingForm({ initial, fabrics: initialFabrics, currency }: { initial: BulkTier[]; fabrics: FabricPricing[]; currency: string }) {
  const { busy, run } = useAction();
  const [rows, setRows] = useState<Row[]>(() => toRows(initial));
  const [fabrics, setFabrics] = useState<FabricRow[]>(() => initialFabrics.map((f, key) => ({ key, name: f.name, rows: toRows(f.tiers) })));
  const nextFabric = useRef(initialFabrics.length);

  const patchFabric = (key: number, patch: Partial<FabricRow>) => setFabrics((all) => all.map((f) => (f.key === key ? { ...f, ...patch } : f)));

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const payload = {
          bulkPricing: toTiers(rows),
          fabrics: fabrics.map((f) => ({ name: f.name, tiers: toTiers(f.rows) })),
        };
        run(() => api("/api/admin/settings", "PATCH", payload), "Bulk pricing saved");
      }}
      className="space-y-4"
    >
      <Panel title="Fabrics and their prices by order quantity">
        <p className="mb-4 text-sm text-muted-foreground">
          Add each fabric you offer and set a price range per piece for every order quantity. When you add or edit a product, tick the fabrics it comes in. Customers choose a fabric on the product page and see that fabric&apos;s prices, marked as a guide with the final price to be discussed.
        </p>
        <div className="space-y-4">
          {fabrics.map((fabric) => (
            <div key={fabric.key} className="border p-3">
              <div className="mb-3 flex items-end gap-3">
                <label className="block flex-1 text-sm font-semibold">
                  Fabric name
                  <input required maxLength={40} list="fabric-names" placeholder="Micro Polyester" value={fabric.name} onChange={(e) => patchFabric(fabric.key, { name: e.target.value })} className={field} />
                </label>
                <button type="button" onClick={() => setFabrics((all) => all.filter((f) => f.key !== fabric.key))} className={dangerButton}>
                  <Trash2 className="size-3.5" /> Remove fabric
                </button>
              </div>
              <TierRows rows={fabric.rows} onChange={(next) => patchFabric(fabric.key, { rows: next })} currency={currency} />
            </div>
          ))}
          {fabrics.length === 0 && <p className="text-sm">No fabrics yet.</p>}
        </div>
        <datalist id="fabric-names">
          {["Micro Polyester", "Dri-Fit", "Cotton", "Interlock", "Mesh", "Lycra"].map((f) => (
            <option key={f} value={f} />
          ))}
        </datalist>
        <button type="button" onClick={() => setFabrics((all) => [...all, { key: nextFabric.current++, name: "", rows: [] }])} disabled={fabrics.length >= MAX_FABRICS} className={`${smallButton} mt-3`}>
          <Plus className="size-3.5" /> Add fabric
        </button>
      </Panel>

      <Panel title="Price by order quantity (products without a fabric)">
        <p className="mb-4 text-sm text-muted-foreground">
          Shown on products that have no fabric chosen, and in the bulk order form. With no ranges, each product shows its own price.
        </p>
        <TierRows rows={rows} onChange={setRows} currency={currency} />
      </Panel>
      <button type="submit" disabled={busy} className={primaryButton}>Save bulk pricing</button>
    </form>
  );
}
