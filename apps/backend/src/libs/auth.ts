import type { Context, Next } from "hono";
import { canAccess } from "@repo/middleware/roles";
import { env } from "@repo/config/env";
import { getOrCreateUserByClerkId } from "../services/auth.service";
import { createClerkClient } from "@clerk/backend";

type Role = "CUSTOMER" | "STAFF" | "ADMIN";
const clerk = createClerkClient({ secretKey: env.CLERK_SECRET_KEY });

function bearer(req: Request) {
  const h = req.headers.get("authorization") || req.headers.get("Authorization");
  if (!h) return null;
  const m = /^Bearer\s+(.+)$/.exec(h);
  return m?.[1] ?? null;
}

function decodeJwtPayload<T = any>(token: string): T {
  const parts = token.split(".");
  if (parts.length < 2) throw new Error("Invalid JWT");
  const payloadB64 = parts[1]!
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(parts[1]!.length / 4) * 4, "=");
  const json = Buffer.from(payloadB64, "base64").toString("utf8");
  return JSON.parse(json);
}

export async function auth(c: Context, next: Next) {
  const token = bearer(c.req.raw);

  // 1) Try Clerk token if present
  if (token) {
    try {
      const payload = decodeJwtPayload<{ sid?: string; sub?: string }>(token);
      if (!payload.sid) throw new Error("No session id (sid)");
      await clerk.sessions.verifySession(payload.sid, token);

      const clerkUser = await clerk.users.getUser(payload.sub!);
      const email = clerkUser.emailAddresses?.[0]?.emailAddress ?? null;
      const dbUser = await getOrCreateUserByClerkId(clerkUser.id, email);

      (c as any).user = {
        id: dbUser.id,
        role: dbUser.role as Role,
        clerkUserId: clerkUser.id,
        email: dbUser.email
      };
    } catch {
      // ignore; we'll fall back below
    }
  }

  // 2) Dev fallback: if no user yet and not production, honor dev headers
  if (!(c as any).user && env.NODE_ENV !== "production") {
    const devId = c.req.header("x-user-id");
    const devRole = (c.req.header("x-user-role") as Role | undefined) ?? "CUSTOMER";
    if (devId) {
      (c as any).user = { id: devId, role: devRole };
    }
  }

  return next();
}

export async function rbac(c: Context, next: Next) {
  const path = new URL(c.req.url).pathname;
  const role = (c as any).user?.role as Role | undefined;

  if (!canAccess(path, role)) {
    const status = role ? 403 : 401;
    return new Response(JSON.stringify({ success: false, error: { code: "UNAUTHORIZED", message: "Login required or insufficient role" } }), {
      status,
      headers: { "content-type": "application/json" }
    });
  }
  return next();
}
