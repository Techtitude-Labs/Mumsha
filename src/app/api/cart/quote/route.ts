import { quoteSchema } from "@/lib/validation";
import { json, readBody, route } from "@/server/api";
import { quoteCart } from "@/server/orders";

export const POST = route(async (request) => {
  const { items } = await readBody(request, quoteSchema);
  return json({ lines: await quoteCart(items) });
});
