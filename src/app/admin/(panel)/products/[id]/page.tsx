import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { PageTitle } from "@/components/admin/ui";
import { requireAdminPage } from "@/server/auth";
import { listCategories } from "@/server/categories";
import { getProductForAdmin } from "@/server/products";
import { getSettings } from "@/server/settings";

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdminPage();
  const id = Number((await params).id);
  const product = Number.isInteger(id) ? await getProductForAdmin(id) : null;
  if (!product) notFound();
  const [categories, { leagues, fabrics }] = await Promise.all([listCategories(true), getSettings()]);

  return (
    <div className="max-w-4xl">
      <PageTitle title="Edit product" />
      <ProductForm
        key={product.id}
        leagues={leagues}
        fabrics={fabrics}
        categories={categories.map(({ id, name }) => ({ id, name }))}
        initial={{
          id: product.id,
          name: product.name,
          team: product.team,
          categoryId: product.categoryId,
          league: product.league ?? "",
          gender: product.gender,
          productType: product.productType ?? "",
          rail: {
            front: product.railFrontUrl ?? "",
            back: product.railBackUrl ?? "",
            side: product.railSideUrl ?? "",
          },
          description: product.description,
          price: String(product.price),
          discountPrice: product.discountPrice ? String(product.discountPrice) : "",
          colors: product.colors.join(", "),
          features: product.features.join(String.fromCharCode(10)),
          specifications: product.specifications.map((spec) => `${spec.label}: ${spec.value}`).join(String.fromCharCode(10)),
          fabrics: product.fabrics,
          isFeatured: product.isFeatured,
          isPopular: product.isPopular,
          isCurrentSeason: product.isCurrentSeason,
          isActive: product.isActive,
          images: product.images.map(({ url, publicId, alt }) => ({ url, publicId, alt })),
          sizes: product.sizes
            .filter((s) => s.isActive)
            .map((s) => ({
              key: s.id,
              id: s.id,
              size: s.size,
              priceAdjustment: String(s.priceAdjustment),
            })),
        }}
      />
    </div>
  );
}
