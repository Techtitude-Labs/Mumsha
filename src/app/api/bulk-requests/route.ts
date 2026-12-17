import { bulkRequestSchema } from "@/lib/validation";
import { clientIp, json, readBody, route } from "@/server/api";
import { createBulkRequest } from "@/server/bulk-requests";
import { rateLimit } from "@/server/rate-limit";

// Open to visitors: validated and rate limited.
export const POST = route(async (request) => {
  const input = await readBody(request, bulkRequestSchema);
  await rateLimit(`bulk:${clientIp(request)}`, 5, 60 * 60);
  // A ceiling for everyone together, in case the address above is spoofed.
  await rateLimit("bulk:all", 100, 60 * 60);
  await createBulkRequest(input);
  return json({ ok: true }, 201);
});
