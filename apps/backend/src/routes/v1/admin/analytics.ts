import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { AnalyticsService } from "../../../services/analytics.service";

const router = new Hono();

function assertAdmin(c: any) {
  const u = getAuthUser(c);
  if (u.role !== "ADMIN" && u.role !== "STAFF") {
    const err = new Error("FORBIDDEN"); (err as any).status = 403; throw err;
  }
}

const RangeSchema = z.object({
  from: z.string().pipe(z.coerce.date()), 
  to: z.string().pipe(z.coerce.date()), 
  interval: z.enum(["day","week","month"]).default("day"),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

// GET /api/v1/admin/analytics/orders?from=...&to=...&interval=day
router.get("/analytics/orders", async (c) => {
  try {
    assertAdmin(c);
    const q = Object.fromEntries(new URL(c.req.url).searchParams);
    const parsed = RangeSchema.safeParse(q);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid query", parsed.error.issues, 400);

    const { from, to, interval } = parsed.data;
    const data = await AnalyticsService.ordersRevenue(new Date(from), new Date(to), interval);
    return ok({ series: data });
  } catch (e:any) {
    return fail(e?.message || "UNKNOWN", "Failed to load analytics", undefined, e?.status ?? 500);
  }
});

// GET /api/v1/admin/analytics/top-products?from=...&to=...&limit=10
router.get("/analytics/top-products", async (c) => {
  try {
    assertAdmin(c);
    const q = Object.fromEntries(new URL(c.req.url).searchParams);
    const parsed = RangeSchema.safeParse(q);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid query", parsed.error.issues, 400);

    const { from, to, limit } = parsed.data;
    const rows = await AnalyticsService.topProducts(new Date(from), new Date(to), limit);
    return ok({ items: rows });
  } catch (e:any) {
    return fail(e?.message || "UNKNOWN", "Failed to load top products", undefined, e?.status ?? 500);
  }
});

// GET /api/v1/admin/analytics/top-categories?from=...&to=...&limit=10
router.get("/analytics/top-categories", async (c) => {
  try {
    assertAdmin(c);
    const q = Object.fromEntries(new URL(c.req.url).searchParams);
    const parsed = RangeSchema.safeParse(q);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid query", parsed.error.issues, 400);

    const { from, to, limit } = parsed.data;
    const rows = await AnalyticsService.topCategories(new Date(from), new Date(to), limit);
    return ok({ items: rows });
  } catch (e:any) {
    return fail(e?.message || "UNKNOWN", "Failed to load top categories", undefined, e?.status ?? 500);
  }
});

// GET /api/v1/admin/analytics/low-stock?threshold=3&sportId=&brandId=
router.get("/analytics/low-stock", async (c) => {
  try {
    assertAdmin(c);
    const url = new URL(c.req.url);
    const threshold = Number(url.searchParams.get("threshold") || 3);
    const sportId = url.searchParams.get("sportId") || undefined;
    const brandId = url.searchParams.get("brandId") || undefined;
    const items = await AnalyticsService.lowStock(threshold, { sportId, brandId });
    return ok({ items, threshold });
  } catch (e:any) {
    return fail(e?.message || "UNKNOWN", "Failed to load low stock", undefined, e?.status ?? 500);
  }
});

export { router as adminAnalyticsRoutes };
