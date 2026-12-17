import { CategoryManager } from "@/components/admin/category-manager";
import { PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/auth";
import { listCategoriesWithCounts } from "@/server/categories";

export default async function CategoriesPage() {
  await requireAdminPage();
  const categories = await listCategoriesWithCounts();
  return (
    <div className="max-w-3xl">
      <PageTitle title="Categories" />
      <CategoryManager categories={categories} />
    </div>
  );
}
