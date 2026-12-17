import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getAdmin } from "./auth";
import { AppError } from "./errors";

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** Rejects cross-site browser requests (CSRF protection for cookie-authenticated calls). */
function assertSameOrigin(request: NextRequest) {
  if (request.method === "GET" || request.method === "HEAD") return;
  const origin = request.headers.get("origin");
  if (!origin) return; // Non-browser clients send no Origin and carry no ambient cookies.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let originHost: string | null = null;
  try {
    originHost = new URL(origin).host;
  } catch {}
  if (originHost !== host) throw new AppError(403, "Cross-site request blocked");
}

/** Wraps a route handler with CSRF checks and consistent error responses. */
export function route<Context>(
  handler: (request: NextRequest, context: Context) => Promise<Response>,
) {
  return async (request: NextRequest, context: Context): Promise<Response> => {
    try {
      assertSameOrigin(request);
      return await handler(request, context);
    } catch (error) {
      if (error instanceof AppError) {
        return json({ error: error.message, details: error.details }, error.status);
      }
      if (error instanceof z.ZodError) {
        return json(
          {
            error: error.issues[0]?.message ?? "Invalid input",
            fields: Object.fromEntries(error.issues.map((i) => [i.path.join("."), i.message])),
          },
          422,
        );
      }
      console.error(error);
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  };
}

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) throw new AppError(401, "Please sign in as an administrator");
  return admin;
}

export async function readBody<S extends z.ZodType>(
  request: NextRequest,
  schema: S,
): Promise<z.output<S>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new AppError(400, "Request body must be valid JSON");
  }
  return schema.parse(body);
}

export function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(404, "Not found");
  return id;
}

export function clientIp(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
