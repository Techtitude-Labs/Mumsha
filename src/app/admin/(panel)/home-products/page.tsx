import { HomeSectionsForm } from "@/components/admin/home-sections-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/auth";
import { listProductsForAdmin } from "@/server/products";
import { getSettings } from "@/server/settings";

export default async function HomeProductsPage() {
  await requireAdminPage();
  const [{ homeSections }, products] = await Promise.all([getSettings(), listProductsForAdmin()]);
  return (
    <div className="max-w-3xl">
      <PageTitle title="Home Page Products" />
      <HomeSectionsForm
        initial={homeSections}
        products={products.map((p) => ({ id: p.id, name: p.name, image: p.images[0]?.url ?? null, isActive: p.isActive }))}
      />
    </div>
  );
}
