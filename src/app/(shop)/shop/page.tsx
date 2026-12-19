import { X } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ShopCard } from "@/components/shop/shop-card";
import { FilterDrawer, FilterSidebar } from "@/components/shop/shop-filters";
import { SortSelect } from "@/components/shop/sort-select";
import { GENDERS, PRODUCT_TYPES, SORT_OPTIONS } from "@/lib/constants";
import { defaultMenu, shopFilterGroups } from "@/lib/menu";
import { cn } from "@/lib/utils";
import { listCategories } from "@/server/categories";
import { listFilterValues, listProducts } from "@/server/products";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Shop Jerseys" };

export default async function ShopPage({ searchParams }: PageProps<"/shop">) {
  const raw = await searchParams;
  const all = (key: string) => [raw[key] ?? []].flat();
  const get = (key: string) => all(key)[0];

  const category = get("category");
  const leagues = all("league");
  const genders = GENDERS.filter((g) => all("gender").includes(g));
  const types = PRODUCT_TYPES.filter((t) => all("type").includes(t));
  const fabrics = all("fabric");
  const q = get("q")?.trim();
  const season = get("season") === "current";
  const sale = get("sale") === "1";
  const sort = SORT_OPTIONS.find((o) => o.value === get("sort"))?.value ?? "newest";

  const [settings, categories, offered, result] = await Promise.all([
    getSettings(),
    listCategories(),
    listFilterValues(),
    listProducts({
      category,
      leagues,
      genders,
      types,
      fabrics,
      minPrice: Number(get("min")) || undefined,
      maxPrice: Number(get("max")) || undefined,
      q,
      sort,
      currentSeason: season,
      onSale: sale,
      page: Number(get("page")) || 1,
    }),
  ]);

  /** The current address with some parts replaced. */
  const href = (changes: Record<string, string | undefined>) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(raw)) {
      if (key !== "page") for (const item of [value ?? []].flat()) query.append(key, item);
    }
    for (const [key, value] of Object.entries(changes)) {
      if (value) query.set(key, value);
      else query.delete(key);
    }
    return query.size ? `/shop?${query}` : "/shop";
  };

  const tabs = [
    { label: "All Jerseys", slug: undefined },
    ...categories.map((c) => ({ label: c.name.replace(/ Jerseys$/, ""), slug: c.slug })),
  ];
  const current = categories.find((c) => c.slug === category);
  const noun = result.total === 1 ? "Product" : "Products";
  // Ticked boxes stay listed even when nothing matches them, so they can be unticked.
  for (const [param, value] of Object.entries(raw)) {
    for (const item of [value ?? []].flat()) offered.add(`${param}=${item}`);
  }
  const filterGroups = shopFilterGroups(
    settings.menu.length ? settings.menu : defaultMenu(categories, settings.leagues),
    settings.fabrics.map((f) => f.name),
    offered,
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-3 pb-12 font-shop sm:px-6">
      <nav aria-label="Categories" className="no-scrollbar flex gap-6 overflow-x-auto border-b lg:justify-center">
        {tabs.map((tab) => {
          const active = category === tab.slug;
          return (
            <Link
              key={tab.label}
              href={href({ category: tab.slug })}
              aria-current={active ? "page" : undefined}
              className={cn(
                "-mb-px shrink-0 border-b-2 pt-4 pb-3 text-[13px] whitespace-nowrap",
                active ? "border-black font-bold" : "border-transparent text-muted-foreground hover:text-black",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {current && (current.imageUrl || current.description) && (
        <div className="flex items-center gap-4 border-b py-4">
          {current.imageUrl && (
            <Image src={current.imageUrl} alt="" width={96} height={96} unoptimized={current.imageUrl.startsWith("/uploads/")} className="size-20 shrink-0 object-cover sm:size-24" />
          )}
          <div>
            <p className="text-base font-bold uppercase">{current.name}</p>
            {current.description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{current.description}</p>}
          </div>
        </div>
      )}

      <div className="grid gap-x-8 pt-4 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <FilterSidebar groups={filterGroups} />

        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h1 className="text-sm font-bold uppercase sm:text-base">
              {result.total} {noun} Available
            </h1>
            <div className="flex items-center gap-1">
              <FilterDrawer groups={filterGroups} />
              <SortSelect value={sort} />
            </div>
          </div>

          {q && (
            <Link href={href({ q: undefined })} className="mb-3 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs">
              Search: “{q}” <X className="size-3.5" aria-label="Clear search" />
            </Link>
          )}

          {result.items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-lg font-semibold uppercase">No jerseys found</p>
              <p className="mt-2 text-sm text-muted-foreground">Try removing a filter or searching for something else.</p>
              <Link href="/shop" className="mt-5 inline-block rounded-full bg-black px-6 py-3 text-sm font-semibold text-white">
                View all jerseys
              </Link>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-x-2 gap-y-6 md:grid-cols-3 md:gap-x-3 xl:grid-cols-4">
              {result.items.map((product, index) => (
                <li key={product.id}>
                  <ShopCard product={product} priority={index < 4} />
                </li>
              ))}
            </ul>
          )}

          {result.pageCount > 1 && (
            <nav aria-label="Pages" className="mt-10 flex items-center justify-center gap-4 text-sm font-semibold">
              {result.page > 1 && (
                <Link href={href({ page: result.page > 2 ? String(result.page - 1) : undefined })} className="rounded-full border border-black px-5 py-2">
                  Previous
                </Link>
              )}
              <span>
                Page {result.page} of {result.pageCount}
              </span>
              {result.page < result.pageCount && (
                <Link href={href({ page: String(result.page + 1) })} className="rounded-full border border-black px-5 py-2">
                  Next
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
