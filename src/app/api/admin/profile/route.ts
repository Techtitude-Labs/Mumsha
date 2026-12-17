import { passwordSchema, profileSchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, readBody, requireAdmin, route } from "@/server/api";
import { changePassword, updateAdminName } from "@/server/auth";
import { rateLimit } from "@/server/rate-limit";

export const PATCH = route(async (request) => {
  const admin = await requireAdmin();
  await updateAdminName(admin.id, (await readBody(request, profileSchema)).name);
  await logActivity(admin, "Updated their profile name");
  return json({ ok: true });
});

export const POST = route(async (request) => {
  const admin = await requireAdmin();
  const { currentPassword, newPassword } = await readBody(request, passwordSchema);
  await rateLimit(`password:${admin.id}`, 8, 15 * 60);
  await changePassword(admin, currentPassword, newPassword);
  await logActivity(admin, "Changed their password");
  return json({ ok: true });
});
