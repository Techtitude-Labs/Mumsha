import { Empty, Pagination, param } from "@/components/admin/list";
import { AddReview, ReviewCard } from "@/components/admin/review-manager";
import { field, outlineButton, PageTitle, Panel } from "@/components/admin/ui";
import { REVIEW_STATUSES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { requireAdminPage } from "@/server/auth";
import { listProductNames } from "@/server/products";
import { listReviewsForAdmin } from "@/server/reviews";

export default async function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  await requireAdminPage();
  const query = await searchParams;
  const status = REVIEW_STATUSES.find((s) => s === param(query, "status"));
  const productId = Number(param(query, "product")) || undefined;
  const rating = Number(param(query, "rating")) || undefined;
  const [result, products] = await Promise.all([
    listReviewsForAdmin({ status, productId, rating, page: Number(param(query, "page")) || 1 }),
    listProductNames(),
  ]);
  const select = cn(field, "mt-0 w-auto max-w-full");

  return (
    <div className="max-w-4xl">
      <PageTitle title="Customer reviews" />
      <AddReview products={products} />
      <form key={JSON.stringify(query)} className="my-4 flex flex-wrap gap-2">
        <select name="status" defaultValue={status ?? ""} aria-label="Status" className={cn(select, "capitalize")}>
          <option value="">Any status</option>
          {REVIEW_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select name="rating" defaultValue={rating ?? ""} aria-label="Rating" className={select}>
          <option value="">Any rating</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>
          ))}
        </select>
        <select name="product" defaultValue={productId ?? ""} aria-label="Product" className={select}>
          <option value="">All products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <button type="submit" className={outlineButton}>Filter</button>
      </form>
      <div className="space-y-3">
        {result.items.length === 0 ? (
          <Panel><Empty>No reviews found.</Empty></Panel>
        ) : (
          result.items.map((review) => <ReviewCard key={review.id} review={review} products={products} />)
        )}
      </div>
      <Pagination path="/admin/reviews" query={query} {...result} />
    </div>
  );
}
