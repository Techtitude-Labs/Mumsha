import { reviewSchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, readBody, requireAdmin, route } from "@/server/api";
import { createReview } from "@/server/reviews";

export const POST = route(async (request) => {
  const admin = await requireAdmin();
  const review = await createReview(await readBody(request, reviewSchema));
  await logActivity(admin, `Added a review from ${review.customerName}`);
  return json({ review }, 201);
});
