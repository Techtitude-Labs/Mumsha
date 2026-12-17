import { settingsSchema } from "@/lib/settings";
import { logActivity } from "@/server/activity";
import { json, readBody, requireAdmin, route } from "@/server/api";
import { getSettings, saveSettings } from "@/server/settings";

export const PATCH = route(async (request) => {
  const admin = await requireAdmin();
  await saveSettings(await readBody(request, settingsSchema.partial()));
  await logActivity(admin, "Updated the website settings");
  return json({ settings: await getSettings() });
});
