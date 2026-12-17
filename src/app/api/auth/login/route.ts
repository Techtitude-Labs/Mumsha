import { loginSchema } from "@/lib/validation";
import { clientIp, json, readBody, route } from "@/server/api";
import { signIn } from "@/server/auth";
import { AppError } from "@/server/errors";
import { rateLimit } from "@/server/rate-limit";

export const POST = route(async (request) => {
  const { email, password } = await readBody(request, loginSchema);
  await rateLimit(`login:${clientIp(request)}`, 8, 15 * 60);
  // Second limit by account, in case the address above is spoofed.
  await rateLimit(`login-account:${email}`, 30, 15 * 60);
  if (!(await signIn(email, password))) throw new AppError(401, "Wrong email or password");
  return json({ ok: true });
});
