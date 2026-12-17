import { z } from "zod";
import { reviewSchema, reviewStatusSchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, parseId, readBody, requireAdmin, route } from "@/server/api";
import { deleteReview, setReviewStatus, updateReview } from "@/server/reviews";

type Context = { params: Promise<{ id: string }> };

// Either just a new status (approve, reject, hide) or the whole edited review.
const patchSchema = z.union([reviewStatusSchema, reviewSchema]);

export const PATCH = route<Context>(async (request, { params }) => {
  const admin = await requireAdmin();
  const id = parseId((await params).id);
  const input = await readBody(request, patchSchema);
  const edited = "comment" in input;
  const review = edited ? await updateReview(id, input) : await setReviewStatus(id, input.status);
  await logActivity(admin, edited ? `Edited the review from ${review.customerName}` : `Marked the review from ${review.customerName} as ${review.status}`);
  return json({ review });
});

export const DELETE = route<Context>(async (_request, { params }) => {
  const admin = await requireAdmin();
  const review = await deleteReview(parseId((await params).id));
  await logActivity(admin, `Deleted the review from ${review.customerName}`);
  return json({ ok: true });
});
