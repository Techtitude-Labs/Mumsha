import { Store, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProductGallery } from "@/components/shop/product-gallery";
import { ProductTabs } from "@/components/shop/product-tabs";
import { PurchasePanel } from "@/components/shop/purchase-panel";
import { ReviewForm } from "@/components/shop/review-form";
import { ShopCard } from "@/components/shop/shop-card";
import { Stars } from "@/components/shop/stars";
import { GENDER_LABELS, PRODUCT_TYPE_LABELS } from "@/lib/constants";
import { lkr } from "@/lib/format";
import { getProductBySlugOrId, listProducts } from "@/server/products";
import { getProductReviews } from "@/server/reviews";
import { getSettings } from "@/server/settings";

const getProduct = cache(getProductBySlugOrId);

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Jersey not found" };
  return { title: product.name, description: product.description.slice(0, 160) };
}

function InfoRow({ icon: Icon, title, children }: { icon: typeof Truck; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg border bg-neutral-50 p-4">
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div>
        <p className="text-[13px] font-bold">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  // Settings first: it also sets the currency label the prices below use.
  const settings = await getSettings();
  const [reviews, sameCategory, others] = await Promise.all([
    getProductReviews(product.id),
    listProducts({ category: product.category.slug, excludeId: product.id, pageSize: 4 }),
    listProducts({ excludeId: product.id, sort: "best-selling", pageSize: 8 }),
  ]);
  const seen = new Set(sameCategory.items.map((item) => item.id));
  const related = [...sameCategory.items, ...others.items.filter((item) => !seen.has(item.id))].slice(0, 4);

  const count = reviews.items.length;
  const link = "font-semibold text-black underline underline-offset-2";

  const facts = [
    ["Brand", product.team],
    ["Category", product.category.name],
    ["Fits", GENDER_LABELS[product.gender]],
    ["Type", product.productType ? PRODUCT_TYPE_LABELS[product.productType] : ""],
    ["Sizes", product.sizes.map((s) => s.size).join(", ")],
    ["Colours", product.colors.join(", ")],
    ...product.specifications.map((spec) => [spec.label, spec.value]),
  ].filter(([, value]) => value);

  return (
    <div className="mx-auto w-full max-w-7xl pb-12 font-shop sm:px-6 sm:pt-6">
      <div className="grid items-start gap-x-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:grid-rows-[auto_1fr] lg:grid-cols-2 lg:gap-x-12">
        <ProductGallery key={product.id} images={product.images} name={product.name} />

        <div className="px-4 pt-4 sm:px-0 md:row-span-2 md:pt-0">
          <p className="mb-1 text-[11px] font-bold tracking-widest text-muted-foreground uppercase">{product.category.name}</p>
          <h1 className="text-xl leading-tight font-bold md:text-2xl">{product.name}</h1>
          <p className="mt-2 mb-4 flex items-center gap-2 text-xs">
            {count > 0 ? (
              <>
                <Stars value={reviews.average} />
                <span className="font-bold">{reviews.average.toFixed(1)}</span>
                <a href="#reviews" className="text-muted-foreground underline-offset-2 hover:underline">
                  {count} review{count === 1 ? "" : "s"}
                </a>
              </>
            ) : (
              <a href="#reviews" className="text-muted-foreground underline-offset-2 hover:underline">No reviews yet</a>
            )}
          </p>

          <PurchasePanel key={product.id} product={product} />

          <div className="mt-5 space-y-3">
            <InfoRow icon={Truck} title="Delivery across Sri Lanka">
              {settings.deliveryFee === 0 ? "Free delivery." : `Delivery from ${lkr(settings.localDistrict ? Math.min(settings.localDeliveryFee, settings.deliveryFee) : settings.deliveryFee)}.`}
              {settings.freeDeliveryThreshold > 0 && ` Free on orders over ${lkr(settings.freeDeliveryThreshold)}.`}{" "}
              <Link href="/delivery-info" className={link}>Read more</Link>
            </InfoRow>
            <InfoRow icon={Store} title="Order through WhatsApp">
              No account or online checkout. Send us an enquiry and we will confirm price, size and delivery with you.
              {settings.address && ` Our office: ${settings.address}.`}
            </InfoRow>
          </div>
        </div>

        <div className="mt-4 px-4 sm:px-0">
          <ProductTabs
            reviewCount={count}
            about={
              <>
                {product.description && <p className="whitespace-pre-line">{product.description}</p>}
                {product.features.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1 pl-5">
                    {product.features.map((feature, index) => (
                      <li key={index}>{feature}</li>
                    ))}
                  </ul>
                )}
                <dl className="mt-4 grid grid-cols-[6rem_1fr] gap-y-1.5">
                  {facts.map(([term, value], index) => (
                    <div key={index} className="contents">
                      <dt className="font-bold">{term}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </>
            }
            reviews={
              <>
              {count === 0 ? (
                <p className="text-muted-foreground">
                  Nobody has reviewed this jersey yet.{" "}
                  Bought it? Tell us what you think.
                </p>
              ) : (
                <ul className="divide-y">
                  {reviews.items.map((review) => (
                    <li key={review.id} className="py-4 first:pt-0">
                      <Stars value={review.rating} />
                      <p className="mt-2">{review.comment}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {review.customerName}
                        {review.location && ` · ${review.location}`}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <ReviewForm productId={product.id} />
              </>
            }
          />
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-10 px-3 sm:px-0">
          <h2 className="mb-4 text-base font-bold uppercase">Related Jerseys</h2>
          <ul className="grid grid-cols-2 gap-x-2 gap-y-6 md:grid-cols-4 md:gap-x-3">
            {related.map((item) => (
              <li key={item.id}>
                <ShopCard product={item} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
