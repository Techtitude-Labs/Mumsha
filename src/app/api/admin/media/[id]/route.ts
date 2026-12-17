import { logActivity } from "@/server/activity";
import { json, parseId, requireAdmin, route } from "@/server/api";
import { deleteMedia } from "@/server/media";

type Context = { params: Promise<{ id: string }> };

export const DELETE = route<Context>(async (_request, { params }) => {
  const admin = await requireAdmin();
  const picture = await deleteMedia(parseId((await params).id));
  await logActivity(admin, `Deleted the stored picture ${picture.name}`);
  return json({ ok: true });
});
