import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { InventoryService } from "../../../services/inventory.service";
import { assertStaff } from "../../../libs/rbac";

const router = new Hono();

const AdjustSchema = z.object({
  variantId: z.string().uuid(),
  delta: z.number().int(), // +in / -out
  reason: z.enum(["PURCHASE","ADJUSTMENT","ORDER","RETURN","CANCELLED"]),
  refType: z.string().optional(),
  refId: z.string().optional(),
  note: z.string().optional()
});

// POST /api/v1/staff/stock/adjust
router.post("/stock/adjust", async (c) => {
  try {
    
    const u = assertStaff(c);
    if (u.role !== "ADMIN" && u.role !== "STAFF") {
      return fail("FORBIDDEN", "Not authorized", undefined, 403);
    }
    const body = await c.req.json();
    const parsed = AdjustSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
    }
    const updated = await InventoryService.adjust({
      ...parsed.data,
      actorUserId: u.id
    });
    return ok(updated);
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to adjust stock", undefined, status);
  }
});

// GET /api/v1/staff/stock/ledger?variantId=&page=&limit=
router.get("/stock/ledger", async (c) => {
  try {
    const u = getAuthUser(c);
    if (u.role !== "ADMIN" && u.role !== "STAFF") {
      return fail("FORBIDDEN", "Not authorized", undefined, 403);
    }
    const url = new URL(c.req.url);
    const variantId = url.searchParams.get("variantId");
    const page = Number(url.searchParams.get("page") || 1);
    const limit = Number(url.searchParams.get("limit") || 20);
    if (!variantId) return fail("VALIDATION_ERROR", "variantId required", undefined, 400);

    const rows = await InventoryService.listLedger(variantId, page, limit);
    return ok({ items: rows, page, limit });
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to load ledger", undefined, status);
  }
});

export { router as staffInventoryRoutes };
