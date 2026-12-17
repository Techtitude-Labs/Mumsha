import { createOrderSchema } from "@/lib/validation";
import { clientIp, json, readBody, requireAdmin, route } from "@/server/api";
import { createOrder, listOrders } from "@/server/orders";
import { rateLimit } from "@/server/rate-limit";

// Public: customers place orders without an account.
export const POST = route(async (request) => {
  await rateLimit(`order:${clientIp(request)}`, 20, 60 * 60);
  const input = await readBody(request, createOrderSchema);
  const order = await createOrder(input);
  return json(
    { orderNumber: order.orderNumber, accessToken: order.accessToken },
    order.created ? 201 : 200,
  );
});

export const GET = route(async (request) => {
  await requireAdmin();
  const params = request.nextUrl.searchParams;
  return json(
    await listOrders({
      q: params.get("q") ?? undefined,
      status: params.get("status") ?? undefined,
      page: Number(params.get("page")) || 1,
    }),
  );
});
