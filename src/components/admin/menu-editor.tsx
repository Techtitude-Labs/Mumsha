"use client";

import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { menuDestinations, type MenuItem, type MenuLink } from "@/lib/menu";
import { Panel, field, outlineButton, smallButton } from "./ui";

const SEARCH = "/shop?q=";
const iconButton = "p-2 disabled:opacity-30";

function move<T>(list: T[], index: number, by: number) {
  const next = [...list];
  [next[index], next[index + by]] = [next[index + by], next[index]];
  return next;
}

type Destinations = ReturnType<typeof menuDestinations>;

/** Name and destination of one menu or sub-menu item. */
function LinkRow({
  link,
  destinations,
  dropdown,
  index,
  count,
  onChange,
  onMove,
  onRemove,
}: {
  link: MenuLink;
  destinations: Destinations;
  /** Main items may have no page of their own, only a sub-menu. */
  dropdown?: boolean;
  index: number;
  count: number;
  onChange: (patch: Partial<MenuLink>) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
}) {
  const known = destinations.some((d) => d.links.some((l) => l.href === link.href));
  const mode = known ? link.href : link.href.startsWith(SEARCH) ? SEARCH : dropdown && link.href === "" ? "" : "custom";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input aria-label="Menu name" placeholder="Name" required maxLength={30} value={link.label} onChange={(e) => onChange({ label: e.target.value })} className={`${field} !mt-0 !w-40`} />
      <select
        aria-label="Opens"
        value={mode}
        onChange={(e) => onChange({ href: e.target.value === "custom" ? "/" : e.target.value })}
        className={`${field} !mt-0 !w-48`}
      >
        {dropdown && <option value="">Only opens its sub-menu</option>}
        {destinations.map((d) => (
          <optgroup key={d.group} label={d.group}>
            {d.links.map((l) => (
              <option key={l.href} value={l.href}>{l.label}</option>
            ))}
          </optgroup>
        ))}
        <option value={SEARCH}>Search for a word (team, name)</option>
        <option value="custom">Other link</option>
      </select>
      {mode === SEARCH && (
        <input
          aria-label="Search word"
          placeholder="e.g. Liverpool"
          required
          maxLength={60}
          value={decodeURIComponent(link.href.slice(SEARCH.length))}
          onChange={(e) => onChange({ href: SEARCH + encodeURIComponent(e.target.value) })}
          className={`${field} !mt-0 !w-40`}
        />
      )}
      {mode === "custom" && (
        <input aria-label="Link" placeholder="/page or https://…" maxLength={300} value={link.href} onChange={(e) => onChange({ href: e.target.value || "/" })} className={`${field} !mt-0 !w-48`} />
      )}
      <div className="flex">
        <button type="button" className={iconButton} disabled={index === 0} onClick={() => onMove(-1)} aria-label="Move up"><ArrowUp className="size-4" /></button>
        <button type="button" className={iconButton} disabled={index === count - 1} onClick={() => onMove(1)} aria-label="Move down"><ArrowDown className="size-4" /></button>
        <button type="button" className={`${iconButton} text-destructive`} onClick={onRemove} aria-label={`Remove ${link.label || "item"}`}><X className="size-4" /></button>
      </div>
    </div>
  );
}

export function MenuEditor({
  menu,
  categories,
  leagues,
  onChange,
  onReset,
}: {
  menu: MenuItem[];
  categories: { name: string; slug: string }[];
  leagues: { name: string; slug: string }[];
  onChange: (menu: MenuItem[]) => void;
  onReset: () => void;
}) {
  const destinations = menuDestinations(categories, leagues);
  const patch = (index: number, change: Partial<MenuItem>) => onChange(menu.map((item, i) => (i === index ? { ...item, ...change } : item)));

  return (
    <Panel title="Header menu">
      <p className="mb-3 text-xs text-muted-foreground">
        Up to 8 menu items. Sub-menu items also become the filters in the shop sidebar, grouped under the menu name. Press Save settings after making changes.
      </p>
      <ul className="space-y-3">
        {menu.map((item, i) => (
          <li key={i} className="border p-3">
            <LinkRow
              link={item}
              destinations={destinations}
              dropdown
              index={i}
              count={menu.length}
              onChange={(change) => patch(i, change)}
              onMove={(by) => onChange(move(menu, i, by))}
              onRemove={() => onChange(menu.filter((_, j) => j !== i))}
            />
            <ul className="mt-2 space-y-2 border-l-2 pl-3">
              {item.children.map((child, c) => (
                <li key={c}>
                  <LinkRow
                    link={child}
                    destinations={destinations}
                    index={c}
                    count={item.children.length}
                    onChange={(change) => patch(i, { children: item.children.map((old, j) => (j === c ? { ...old, ...change } : old)) })}
                    onMove={(by) => patch(i, { children: move(item.children, c, by) })}
                    onRemove={() => patch(i, { children: item.children.filter((_, j) => j !== c) })}
                  />
                </li>
              ))}
            </ul>
            <button type="button" className={`${smallButton} mt-2`} onClick={() => patch(i, { children: [...item.children, { label: "", href: "/shop" }] })}>
              <Plus className="size-3.5" /> Add sub-menu item
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {menu.length < 8 && (
          <button type="button" className={outlineButton} onClick={() => onChange([...menu, { label: "", href: "/shop", children: [] }])}>
            <Plus className="size-4" /> Add menu item
          </button>
        )}
        <button type="button" className={outlineButton} onClick={onReset}>
          Restore the standard menu
        </button>
      </div>
    </Panel>
  );
}
