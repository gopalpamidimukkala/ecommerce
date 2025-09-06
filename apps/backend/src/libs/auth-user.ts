import { Context, Hono } from "hono";

export type AuthedUser = { id: string; role: "CUSTOMER"| "ADMIN" | "STAFF"; email?: string; clerkUserId: string };

export function getAuthUser(c: Context): AuthedUser {
    const u = (c as any).user as AuthedUser | undefined;
    if (!u) {
        const err = new Error("UNAUTHORIZED");
        (err as any).status = 401;
        throw err;
    }
    return u
}