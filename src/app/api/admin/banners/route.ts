import { bannerSchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, readBody, requireAdmin, route } from "@/server/api";
import { createBanner } from "@/server/banners";

export const POST = route(async (request) => {
  const admin = await requireAdmin();
  const banner = await createBanner(await readBody(request, bannerSchema));
  await logActivity(admin, banner.title ? `Added the banner "${banner.title}"` : "Added a banner");
  return json({ banner }, 201);
});
