"use client";

import { useState } from "react";
import type { ReviewStatus } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { api, useAction } from "./client";
import { ConfirmButton } from "./confirm-button";
import { Rating, ReviewBadge } from "./list";
import { Panel, dangerButton, field, outlineButton, primaryButton } from "./ui";

type Review = {
  id: number;
  customerName: string;
  location: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  productId: number | null;
};

type ProductOption = { id: number; name: string };

const BLANK = {
  customerName: "",
  location: "",
  rating: 5,
  comment: "",
  status: "approved" as ReviewStatus,
  productId: null as number | null,
};

function ReviewForm({ review, products }: { review?: Review; products: ProductOption[] }) {
  const { busy, run } = useAction();
  const [values, setValues] = useState(
    review
      ? {
          customerName: review.customerName,
          location: review.location,
          rating: review.rating,
          comment: review.comment,
          status: review.status,
          productId: review.productId,
        }
      : BLANK,
  );
  const set = (patch: Partial<typeof BLANK>) => setValues((v) => ({ ...v, ...patch }));

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const ok = await run(
      () =>
        review
          ? api(`/api/admin/reviews/${review.id}`, "PATCH", values)
          : api("/api/admin/reviews", "POST", values),
      "Review saved",
    );
    if (ok && !review) setValues(BLANK);
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[2fr_2fr_1fr]">
        <label className="text-sm font-semibold">
          Customer name
          <input required minLength={2} maxLength={60} value={values.customerName} onChange={(e) => set({ customerName: e.target.value })} className={field} />
        </label>
        <label className="text-sm font-semibold">
          Town (optional)
          <input maxLength={60} value={values.location} onChange={(e) => set({ location: e.target.value })} className={field} />
        </label>
        <label className="text-sm font-semibold">
          Stars
          <select value={values.rating} onChange={(e) => set({ rating: Number(e.target.value) })} className={field}>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="block text-sm font-semibold">
        About which jersey (optional, shows stars on its page)
        <select value={values.productId ?? ""} onChange={(e) => set({ productId: e.target.value ? Number(e.target.value) : null })} className={field}>
          <option value="">The shop in general</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-semibold">
        What they said
        <textarea required minLength={5} maxLength={500} rows={2} value={values.comment} onChange={(e) => set({ comment: e.target.value })} className={field} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className={review ? outlineButton : primaryButton}>
          {review ? "Save changes" : "Add review"}
        </button>
      </div>
    </form>
  );
}

export function AddReview({ products }: { products: ProductOption[] }) {
  return (
    <details className="border bg-white p-4">
      <summary className="cursor-pointer text-sm font-bold uppercase">Add a review yourself</summary>
      <p className="my-3 text-sm text-muted-foreground">Only add feedback a real customer gave you, with their permission.</p>
      <ReviewForm products={products} />
    </details>
  );
}

const ACTIONS: { status: ReviewStatus; label: string }[] = [
  { status: "approved", label: "Approve" },
  { status: "rejected", label: "Reject" },
  { status: "hidden", label: "Hide" },
];

export function ReviewCard({ review, products }: { review: Review & { createdAt: Date; productName: string | null }; products: ProductOption[] }) {
  const { busy, run } = useAction();
  const url = `/api/admin/reviews/${review.id}`;

  return (
    <Panel>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <Rating value={review.rating} />
        <ReviewBadge status={review.status} />
        <span className="font-semibold">{review.customerName}</span>
        {review.location && <span className="text-muted-foreground">{review.location}</span>}
        <span className="ml-auto text-xs text-muted-foreground">{formatDateTime(review.createdAt)}</span>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{review.productName ?? "The shop in general"}</p>
      <p className="mt-2 text-sm whitespace-pre-line">{review.comment}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {ACTIONS.filter((a) => a.status !== review.status).map((action) => (
          <button
            key={action.status}
            type="button"
            disabled={busy}
            onClick={() => run(() => api(url, "PATCH", { status: action.status }), `Review ${action.status}`)}
            className={action.status === "approved" ? primaryButton : outlineButton}
          >
            {action.label}
          </button>
        ))}
        <ConfirmButton
          title="Delete review?"
          message={`The review from ${review.customerName} will be removed for good.`}
          disabled={busy}
          onConfirm={() => run(() => api(url, "DELETE"), "Review deleted")}
          className={`${dangerButton} ml-auto`}
        >
          Delete
        </ConfirmButton>
      </div>
      <details className="mt-3 border-t pt-3">
        <summary className="cursor-pointer text-sm font-semibold">Edit</summary>
        <div className="mt-3">
          {/* Keyed by status, so saving an edit never undoes an approval made above. */}
          <ReviewForm key={review.status} review={review} products={products} />
        </div>
      </details>
    </Panel>
  );
}
