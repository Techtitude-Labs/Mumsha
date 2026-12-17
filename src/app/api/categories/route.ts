import { categorySchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, readBody, requireAdmin, route } from "@/server/api";
import { createCategory, listCategories } from "@/server/categories";

export const GET = route(async () => json({ categories: await listCategories() }));

export const POST = route(async (request) => {
  const admin = await requireAdmin();
  const category = await createCategory(await readBody(request, categorySchema));
  await logActivity(admin, `Added the category "${category.name}"`);
  return json({ category }, 201);
});
