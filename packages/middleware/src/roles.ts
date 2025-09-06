export type Role = "CUSTOMER" | "STAFF" | "ADMIN";

export function canAccess(path: string, role?: Role): boolean {
    if (!role) return false;
    if (path.startsWith("/api/v1/admin")) return role === "ADMIN";
    if (path.startsWith("/api/v1/staff")) return role === "ADMIN" || role === "STAFF";
    if (path.startsWith("api/v1/user")) return role === "ADMIN" || role === "STAFF" || role === "CUSTOMER";
    return true // public
}

export function assertAccess(path: string, role?: Role) {
    if (!canAccess(path, role)) {
        const err = new Error("FORBIDDEN");
        (err as any).status = 403;
        throw err;
    }
}