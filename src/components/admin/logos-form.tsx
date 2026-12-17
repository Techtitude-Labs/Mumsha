"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { MAX_LOGOS, type Company, type League } from "@/lib/home-logos";
import { api, useAction } from "./client";
import { UploadButton } from "./image-upload";
import { dangerButton, field, Panel, primaryButton, smallButton } from "./ui";

type Row = { key: number; slug: string; name: string; logoUrl: string };

export function LogosForm({ leagues, companies }: { leagues: League[]; companies: Company[] }) {
  const { busy, run } = useAction();
  const nextKey = useRef(leagues.length + companies.length);
  const [leagueRows, setLeagueRows] = useState<Row[]>(() => leagues.map((l, key) => ({ ...l, key })));
  const [companyRows, setCompanyRows] = useState<Row[]>(() => companies.map((c, i) => ({ ...c, slug: "", key: leagues.length + i })));

  const list = (title: string, help: string, noun: string, rows: Row[], setRows: React.Dispatch<React.SetStateAction<Row[]>>) => {
    const change = (key: number, patch: Partial<Row>) => setRows((all) => all.map((row) => (row.key === key ? { ...row, ...patch } : row)));
    const move = (index: number, by: -1 | 1) =>
      setRows((all) => {
        const next = [...all];
        [next[index], next[index + by]] = [next[index + by], next[index]];
        return next;
      });
    return (
      <Panel title={title}>
        <p className="mb-1 text-sm text-muted-foreground">{help}</p>
        <p className="mb-4 text-xs text-muted-foreground">Required logo size: 400 × 160 px (5:2 wide), PNG with a transparent background, up to 4 MB.</p>
        <div className="space-y-3">
          {rows.map((row, i) => (
            <div key={row.key} className="flex flex-wrap items-end gap-3 border p-3">
              {row.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin preview
                <img src={row.logoUrl} alt="" className="h-16 w-24 border bg-muted object-contain" />
              ) : (
                <div className="flex h-16 w-24 items-center justify-center border border-dashed text-xs text-muted-foreground">No logo</div>
              )}
              <label className="block min-w-48 flex-1 text-sm font-semibold">
                {noun} name
                <input required maxLength={60} value={row.name} onChange={(e) => change(row.key, { name: e.target.value })} className={field} />
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <UploadButton label={row.logoUrl ? "Replace logo" : "Upload logo"} onUpload={(image) => change(row.key, { logoUrl: image.url })} />
                {row.logoUrl && (
                  <button type="button" onClick={() => change(row.key, { logoUrl: "" })} className={smallButton}>Remove logo</button>
                )}
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${row.name || noun} up`} className={smallButton}>
                  <ArrowUp className="size-3.5" />
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label={`Move ${row.name || noun} down`} className={smallButton}>
                  <ArrowDown className="size-3.5" />
                </button>
                <button type="button" onClick={() => setRows((all) => all.filter((r) => r.key !== row.key))} className={dangerButton}>
                  <Trash2 className="size-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
          {rows.length === 0 && <p className="text-sm">Nothing added yet, so this section is hidden on the home page.</p>}
        </div>
        <button
          type="button"
          onClick={() => {
            const key = nextKey.current++;
            setRows((all) => [...all, { key, slug: "", name: "", logoUrl: "" }]);
          }}
          disabled={rows.length >= MAX_LOGOS}
          className={`${smallButton} mt-3`}
        >
          <Plus className="size-3.5" /> Add {noun.toLowerCase()}
        </button>
      </Panel>
    );
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(async () => {
          const saved = await api<{ settings: { leagues: League[] } }>("/api/admin/settings", "PATCH", {
            leagues: leagueRows.map(({ slug, name, logoUrl }) => ({ slug, name, logoUrl })),
            companies: companyRows.map(({ name, logoUrl }) => ({ name, logoUrl })),
          });
          // Keep the new web addresses, so renaming a league just added keeps its products.
          setLeagueRows((all) => all.map((row, i) => ({ ...row, slug: saved.settings.leagues[i]?.slug ?? row.slug })));
        }, "Logos saved");
      }}
      className="space-y-4"
    >
      <p className="text-sm text-muted-foreground">Logo size: about 400 × 400 px. A PNG with a see-through or white background looks best. JPG, PNG or WebP, up to 4 MB.</p>
      {list("Popular leagues", "Shown on the home page. Each league can also be chosen on a product, and clicking it shows those products.", "League", leagueRows, setLeagueRows)}
      {list("Companies we have worked with", "Shown on the home page below the leagues.", "Company", companyRows, setCompanyRows)}
      <button type="submit" disabled={busy} className={primaryButton}>Save leagues and companies</button>
    </form>
  );
}
