import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { ShipmentService } from "../../../services/shipment.service";

const router = new Hono();

function assertStaff(c: any) {
  const u = getAuthUser(c);
  if (u.role !== "ADMIN" && u.role !== "STAFF") {
    const err = new Error("FORBIDDEN");
    (err as any).status = 403;
    throw err;
  }
}

const CreateSchema = z.object({
  courier: z.string().min(2),
  trackingNo: z.string().optional(),
  weightGrams: z.number().int().positive().optional(),
  cost: z.number().nonnegative().optional()
});

const UpdateSchema = z.object({
  courier: z.string().min(2).optional(),
  trackingNo: z.string().optional(),
  weightGrams: z.number().int().positive().optional(),
  cost: z.number().nonnegative().optional(),
  status: z.enum([
    "READY","DISPATCHED","IN_TRANSIT","OUT_FOR_DELIVERY","DELIVERED","RETURNED"
  ]).optional()
});

// POST /api/v1/staff/orders/:orderId/shipments
router.post("/orders/:orderId/shipments", async (c) => {
  try {
    assertStaff(c);
    const orderId = c.req.param("orderId");
    const body = await c.req.json();
    const parsed = CreateSchema.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);
    const created = await ShipmentService.create(orderId, parsed.data);
    return ok(created, { status: 201 });
  } catch (e:any) {
    return fail(e?.message || "UNKNOWN", "Failed to create shipment", undefined, e?.status ?? 500);
  }
});

// PUT /api/v1/staff/shipments/:id
router.put("/shipments/:id", async (c) => {
  try {
    assertStaff(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = UpdateSchema.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);
    const updated = await ShipmentService.update(id, parsed.data);
    return ok(updated);
  } catch (e:any) {
    return fail(e?.message || "UNKNOWN", "Failed to update shipment", undefined, e?.status ?? 500);
  }
});

// GET /api/v1/staff/orders/:orderId/shipments
router.get("/orders/:orderId/shipments", async (c) => {
  try {
    assertStaff(c);
    const orderId = c.req.param("orderId");
    const rows = await ShipmentService.list(orderId);
    return ok(rows);
  } catch (e:any) {
    return fail(e?.message || "UNKNOWN", "Failed to list shipments", undefined, e?.status ?? 500);
  }
});

export { router as staffShipmentsRoutes };
