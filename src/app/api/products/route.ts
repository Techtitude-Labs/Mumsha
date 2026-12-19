import { GENDERS, PRODUCT_TYPES, SORT_OPTIONS } from "@/lib/constants";
import { createProductSchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, readBody, requireAdmin, route } from "@/server/api";
import { createProduct, getProductForAdmin, listProducts } from "@/server/products";

export const GET = route(async (request) => {
  const params = request.nextUrl.searchParams;
  const result = await listProducts({
    category: params.get("category") ?? undefined,
    leagues: params.getAll("league"),
    genders: GENDERS.filter((g) => params.getAll("gender").includes(g)),
    types: PRODUCT_TYPES.filter((t) => params.getAll("type").includes(t)),
    fabrics: params.getAll("fabric"),
    minPrice: Number(params.get("min")) || undefined,
    maxPrice: Number(params.get("max")) || undefined,
    q: params.get("q") ?? undefined,
    sort: SORT_OPTIONS.find((o) => o.value === params.get("sort"))?.value,
    onSale: params.get("sale") === "1",
    page: Number(params.get("page")) || 1,
    pageSize: Number(params.get("pageSize")) || undefined,
  });
  return json(result);
});

export const POST = route(async (request) => {
  const admin = await requireAdmin();
  const input = await readBody(request, createProductSchema);
  const id = await createProduct(input);
  await logActivity(admin, `Added the product "${input.name}"`);
  return json({ product: await getProductForAdmin(id) }, 201);
});
