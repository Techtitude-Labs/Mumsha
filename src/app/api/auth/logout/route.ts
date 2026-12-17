import { json, route } from "@/server/api";
import { signOut } from "@/server/auth";

export const POST = route(async () => {
  await signOut();
  return json({ ok: true });
});
