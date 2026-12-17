import { updateProductSchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, parseId, readBody, requireAdmin, route } from "@/server/api";
import { notFoundError } from "@/server/errors";
import {
  deleteProduct,
  getProductBySlugOrId,
  getProductForAdmin,
  updateProduct,
} from "@/server/products";

type Context = { params: Promise<{ id: string }> };

export const GET = route<Context>(async (_request, { params }) => {
  const product = await getProductBySlugOrId((await params).id);
  if (!product) throw notFoundError("Product");
  return json({ product });
});

export const PATCH = route<Context>(async (request, { params }) => {
  const admin = await requireAdmin();
  const id = parseId((await params).id);
  await updateProduct(id, await readBody(request, updateProductSchema));
  const product = await getProductForAdmin(id);
  await logActivity(admin, `Updated the product "${product?.name}"`);
  return json({ product });
});

export const DELETE = route<Context>(async (_request, { params }) => {
  const admin = await requireAdmin();
  const id = parseId((await params).id);
  const name = (await getProductForAdmin(id))?.name;
  const result = await deleteProduct(id);
  await logActivity(admin, `Deleted the product "${name}"`);
  return json(result);
});
