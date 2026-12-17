import { updateOrderSchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, parseId, readBody, requireAdmin, route } from "@/server/api";
import { getAdmin } from "@/server/auth";
import { AppError, notFoundError } from "@/server/errors";
import { getOrderById, getOrderForCustomer, publicOrder, updateOrder } from "@/server/orders";

type Context = { params: Promise<{ id: string }> };

/**
 * Admins use the numeric id. A customer uses the order number plus the secret token
 * they received at checkout: /api/orders/JS-...?token=...
 */
export const GET = route<Context>(async (request, { params }) => {
  const key = (await params).id;
  const token = request.nextUrl.searchParams.get("token");
  if (token) {
    const order = await getOrderForCustomer(key, token);
    if (!order) throw notFoundError("Order");
    return json({ order: publicOrder(order) });
  }
  if (!(await getAdmin())) throw new AppError(401, "Please sign in as an administrator");
  const order = await getOrderById(parseId(key));
  if (!order) throw notFoundError("Order");
  return json({ order });
});

export const PATCH = route<Context>(async (request, { params }) => {
  const admin = await requireAdmin();
  const id = parseId((await params).id);
  await updateOrder(id, await readBody(request, updateOrderSchema));
  const order = await getOrderById(id);
  await logActivity(admin, `Updated order ${order?.orderNumber}`);
  return json({ order });
});
