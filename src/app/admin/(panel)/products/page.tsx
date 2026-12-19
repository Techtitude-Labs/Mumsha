import { Plus } from "lucide-react";
import Link from "next/link";
import { Empty, Pagination, param } from "@/components/admin/list";
import { ProductActions } from "@/components/admin/product-actions";
import { field, outlineButton, PageTitle, Panel, primaryButton } from "@/components/admin/ui";
import { lkr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireAdminPage } from "@/server/auth";
import { listCategories } from "@/server/categories";
import { listProductPageForAdmin } from "@/server/products";
import { getSettings } from "@/server/settings";

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  await requireAdminPage();
  // Sets the currency label used by the prices below.
  await getSettings();
  const query = await searchParams;
  const q = param(query, "q");
  const categoryId = Number(param(query, "category")) || undefined;
  const visibility = (["visible", "hidden"] as const).find((v) => v === param(query, "visibility"));
  const [result, categories] = await Promise.all([
    listProductPageForAdmin({ q, categoryId, visibility, page: Number(param(query, "page")) || 1 }),
    listCategories(true),
  ]);
  const control = cn(field, "mt-0 w-auto max-w-full");

  return (
    <>
      <PageTitle title="Products">
        <Link href="/admin/products/new" className={primaryButton}>
          <Plus className="size-4" /> Add product
        </Link>
      </PageTitle>
      <form key={JSON.stringify(query)} role="search" className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search name or brand" aria-label="Search products" className={control} />
        <select name="category" defaultValue={categoryId ?? ""} aria-label="Category" className={control}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select name="visibility" defaultValue={visibility ?? ""} aria-label="Visibility" className={control}>
          <option value="">Visible and hidden</option>
          <option value="visible">Visible</option>
          <option value="hidden">Hidden</option>
        </select>
        <button type="submit" className={outlineButton}>Filter</button>
      </form>
      <Panel>
        {result.items.length === 0 ? (
          <Empty>No products found.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="block w-full text-left text-sm md:table md:min-w-[52rem]">
              <thead className="hidden md:table-header-group">
                <tr className="text-xs uppercase">
                  {["Product", "Category", "Price", "Shop", "Actions"].map((h) => (
                    <th key={h} className="px-2 py-2">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="block md:table-row-group">
                {result.items.map((product) => {
                  return (
                    <tr key={product.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t py-3 text-xs md:table-row md:text-sm md:py-0">
                      <td className="w-full px-2 py-1 md:table-cell md:w-auto md:py-2">
                        <Link href={`/admin/products/${product.id}`} className="flex items-center gap-3">
                          {product.images[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element -- small admin thumbnail
                            <img src={product.images[0].url} alt="" className="size-12 bg-muted object-cover" />
                          ) : (
                            <span className="size-12 bg-muted" />
                          )}
                          <span>
                            <span className="font-semibold hover:underline">{product.name}</span>
                            <span className="block text-xs text-muted-foreground">{product.team}{product.isFeatured && " · Featured"}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-2 py-1 text-muted-foreground md:table-cell md:py-2 md:text-inherit">{product.category.name}</td>
                      <td className="px-2 py-1 font-semibold whitespace-nowrap md:table-cell md:py-2">
                        {lkr(product.discountPrice ?? product.price)}
                        {product.discountPrice && <s className="block text-xs text-muted-foreground">{lkr(product.price)}</s>}
                      </td>
                      <td className="px-2 py-1 text-muted-foreground md:table-cell md:py-2 md:text-inherit">{product.isActive ? "Visible" : "Hidden"}</td>
                      <td className="w-full px-2 py-1 md:table-cell md:w-auto md:py-2"><ProductActions id={product.id} name={product.name} isActive={product.isActive} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Pagination path="/admin/products" query={query} {...result} />
    </>
  );
}
