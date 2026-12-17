import { publicReviewSchema } from "@/lib/validation";
import { clientIp, json, readBody, route } from "@/server/api";
import { rateLimit } from "@/server/rate-limit";
import { submitReview } from "@/server/reviews";

// Open to visitors: validated, rate limited, and hidden until approved.
export const POST = route(async (request) => {
  const input = await readBody(request, publicReviewSchema);
  await rateLimit(`review:${clientIp(request)}`, 5, 60 * 60);
  await rateLimit("review:all", 100, 60 * 60);
  await submitReview(input);
  return json({ ok: true }, 201);
});
