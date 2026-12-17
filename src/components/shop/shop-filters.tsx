"use client";

import { ChevronUp, SlidersHorizontal } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { GENDERS, GENDER_LABELS, KIT_TYPES, KIT_TYPE_LABELS } from "@/lib/constants";
import type { FilterGroup, FilterOption } from "@/lib/menu";

// Filters that are always offered. The rest come from the header menu.
const FIXED_GROUPS: FilterGroup[] = [
  {
    title: "Gender",
    options: GENDERS.filter((g) => g !== "unisex").map((g) => ({ param: "gender", value: g, label: GENDER_LABELS[g] })),
  },
  { title: "Kit Type", options: KIT_TYPES.map((k) => ({ param: "kit", value: k, label: KIT_TYPE_LABELS[k] })) },
  {
    title: "Offers",
    options: [
      { param: "sale", value: "1", label: "On sale" },
      { param: "season", value: "current", label: "25/26 Season" },
    ],
  },
];

// The shop can only filter by one of these at a time.
const SINGLE = ["category", "q"];

/** The checkboxes. Ticking one updates the address, so results can be shared and bookmarked. */
function FilterGroups({ menuGroups }: { menuGroups: FilterGroup[] }) {
  const inMenu = new Set(menuGroups.flatMap((g) => g.options.map((o) => `${o.param}=${o.value}`)));
  const groups = [
    ...menuGroups,
    ...FIXED_GROUPS.map((g) => ({ ...g, options: g.options.filter((o) => !inMenu.has(`${o.param}=${o.value}`)) })).filter((g) => g.options.length),
  ];
  const params = [...new Set(groups.flatMap((g) => g.options.map((o) => o.param)))];
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  // Lets a box tick immediately while the results load.
  const [query, setQuery] = useOptimistic(searchParams.toString());
  const current = new URLSearchParams(query);

  function apply(next: URLSearchParams) {
    next.delete("page");
    startTransition(() => {
      setQuery(next.toString());
      router.push(next.size ? `/shop?${next}` : "/shop", { scroll: false });
    });
  }

  function toggle({ param, value }: FilterOption, checked: boolean) {
    const next = new URLSearchParams(query);
    const values = SINGLE.includes(param) ? [] : next.getAll(param).filter((v) => v !== value);
    next.delete(param);
    for (const v of checked ? [...values, value] : values) next.append(param, v);
    apply(next);
  }

  function clear() {
    const next = new URLSearchParams(query);
    for (const param of params) next.delete(param);
    apply(next);
  }

  return (
    <>
      {groups.map((group, i) => (
        <details key={i} open className="group border-b py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
            {group.title}
            <ChevronUp className="size-4 rotate-180 transition-transform group-open:rotate-0" />
          </summary>
          <ul className="mt-2">
            {group.options.map((option) => (
              <li key={`${option.param}-${option.value}`}>
                <label className="flex cursor-pointer items-center gap-2.5 py-1.5 text-[13px]">
                  <input
                    type="checkbox"
                    checked={current.getAll(option.param).includes(option.value)}
                    onChange={(event) => toggle(option, event.target.checked)}
                    className="size-4 accent-black"
                  />
                  {option.label}
                </label>
              </li>
            ))}
          </ul>
        </details>
      ))}
      {params.some((p) => current.has(p)) && (
        <button type="button" onClick={clear} className="mt-4 w-full border border-black py-2 text-[13px] font-semibold uppercase hover:bg-black hover:text-white">
          Clear all filters
        </button>
      )}
    </>
  );
}

export function FilterSidebar({ menuGroups }: { menuGroups: FilterGroup[] }) {
  return (
    <aside aria-label="Product filters" className="hidden lg:block">
      <h2 className="flex h-10 items-center text-base font-bold uppercase">Product Filters</h2>
      <FilterGroups menuGroups={menuGroups} />
    </aside>
  );
}

/** The same filters in a slide-out panel for phones and tablets. */
export function FilterDrawer({ menuGroups }: { menuGroups: FilterGroup[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="flex size-10 items-center justify-center lg:hidden" aria-label="Filters">
        <SlidersHorizontal className="size-5" />
      </SheetTrigger>
      <SheetContent side="left" className="w-72 overflow-y-auto bg-white px-5 pb-8">
        <SheetTitle className="pt-5 text-base font-bold uppercase">Product Filters</SheetTitle>
        <div>
          <FilterGroups menuGroups={menuGroups} />
        </div>
        <button type="button" onClick={() => setOpen(false)} className="w-full rounded-full bg-black py-3 text-sm font-bold text-white">
          Show results
        </button>
      </SheetContent>
    </Sheet>
  );
}
