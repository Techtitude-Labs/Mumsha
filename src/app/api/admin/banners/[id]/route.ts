import { z } from "zod";
import { bannerSchema, toggleSchema } from "@/lib/validation";
import { logActivity } from "@/server/activity";
import { json, parseId, readBody, requireAdmin, route } from "@/server/api";
import { deleteBanner, updateBanner } from "@/server/banners";

type Context = { params: Promise<{ id: string }> };

const patchSchema = z.union([toggleSchema, bannerSchema]);
const named = (title: string) => (title ? `the banner "${title}"` : "a banner");

export const PATCH = route<Context>(async (request, { params }) => {
  const admin = await requireAdmin();
  const id = parseId((await params).id);
  const input = await readBody(request, patchSchema);
  const banner = await updateBanner(id, input);
  const verb = "placement" in input ? "Edited" : banner.isActive ? "Showed" : "Hid";
  await logActivity(admin, `${verb} ${named(banner.title)}`);
  return json({ banner });
});

export const DELETE = route<Context>(async (_request, { params }) => {
  const admin = await requireAdmin();
  const banner = await deleteBanner(parseId((await params).id));
  await logActivity(admin, `Deleted ${named(banner.title)}`);
  return json({ ok: true });
});
