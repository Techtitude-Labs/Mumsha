import { json, requireAdmin, route } from "@/server/api";
import { getNotifications } from "@/server/notifications";

export const GET = route(async () => {
  await requireAdmin();
  return json(await getNotifications());
});
