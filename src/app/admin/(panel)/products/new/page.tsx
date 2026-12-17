import { ProductForm } from "@/components/admin/product-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/auth";
import { listCategories } from "@/server/categories";
import { getSettings } from "@/server/settings";

export default async function NewProductPage() {
  await requireAdminPage();
  const [categories, { leagues, fabrics }] = await Promise.all([listCategories(true), getSettings()]);
  return (
    <div className="max-w-4xl">
      <PageTitle title="Add product" />
      <ProductForm leagues={leagues} fabrics={fabrics} categories={categories.map(({ id, name }) => ({ id, name }))} />
    </div>
  );
}
