import { categorySchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, parseId, readBody, requireAdmin, route } from "@/server/api";
import { deleteCategory, updateCategory } from "@/server/categories";

type Context = { params: Promise<{ id: string }> };

export const PATCH = route<Context>(async (request, { params }) => {
  const admin = await requireAdmin();
  const id = parseId((await params).id);
  const category = await updateCategory(id, await readBody(request, categorySchema));
  await logActivity(admin, `Updated the category "${category.name}"`);
  return json({ category });
});

export const DELETE = route<Context>(async (_request, { params }) => {
  const admin = await requireAdmin();
  const category = await deleteCategory(parseId((await params).id));
  await logActivity(admin, `Deleted the category "${category.name}"`);
  return json({ ok: true });
});
