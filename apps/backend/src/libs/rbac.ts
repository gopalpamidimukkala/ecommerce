import { getAuthUser } from "./auth-user";

export function assertAdmin(c: any) {
  const u = getAuthUser(c);
  if (u.role !== "ADMIN") {
    const err: any = new Error("FORBIDDEN");
    err.status = 403;
    throw err;
  }
  return u;
}

export function assertStaff(c: any) {
  const u = getAuthUser(c);
  if (u.role !== "ADMIN" && u.role !== "STAFF") {
    const err: any = new Error("FORBIDDEN");
    err.status = 403;
    throw err;
  }
  return u;
}

export function assertCustomer(c: any) {
    const u = getAuthUser(c);
    if (!u?.id) {
      const err: any = new Error("UNAUTHORIZED");
      err.status = 401;
      throw err;
    }
    return u;
}