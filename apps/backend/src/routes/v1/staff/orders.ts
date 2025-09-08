import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { StaffOrdersService } from "../../../services/staff-orders.service";
import { getAuthUser } from "../../../libs/auth-user";
import { InventoryService } from "apps/backend/src/services/inventory.service";
import { prismaClient } from "packages/db";
import { assertStaff, assertAdmin } from "../../../libs/rbac";



const router = new Hono();

// list orders: GET /api/v1/staff/orders?status=&q=&page=&limit=
router.get("/orders", async (c) => {
  try {
    const _u = getAuthUser(c); // presence check; RBAC already limits to STAFF/ADMIN
    const url = new URL(c.req.url);
    const status = url.searchParams.get("status") || undefined;
    const q = url.searchParams.get("q") || undefined;
    const page = Number(url.searchParams.get("page") ?? 1);
    const limit = Number(url.searchParams.get("limit") ?? 20);
    const data = await StaffOrdersService.list({ status, q, page, limit });
    return ok(data);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to list orders", undefined, e?.status ?? 500);
  }
});

const StatusSchema = z.object({
  status: z.enum([
    "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED",
    "RETURN_REQUESTED", "RETURNED"
  ])
});

// update order status: PUT /api/v1/staff/orders/:id/status { status }
router.put("/orders/:id/status", async (c) => {
  try {
    const _u = getAuthUser(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = StatusSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
    }
    const order = await StaffOrdersService.setStatus(id, parsed.data.status);
    return ok(order);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to update status", undefined, e?.status ?? 500);
  }
});

const ShipSchema = z.object({
  courier: z.string().min(2),
  trackingNo: z.string().optional(),
  weightGrams: z.number().int().positive().optional(),
  cost: z.number().nonnegative().optional()
});

// create shipment: POST /api/v1/staff/orders/:id/ship { courier, trackingNo?, weightGrams?, cost? }
router.post("/orders/:id/ship", async (c) => {
  try {
    const _u = getAuthUser(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = ShipSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
    }
    const shipment = await StaffOrdersService.createShipment(id, parsed.data);
    return ok(shipment, { status: 201 });
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to create shipment", undefined, e?.status ?? 500);
  }
});

const ShipmentStatusSchema = z.object({
  status: z.enum(["READY", "DISPATCHED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "RETURNED"])
});

// update shipment status: PUT /api/v1/staff/shipments/:id/status { status }
router.put("/shipments/:id/status", async (c) => {
  try {
    const _u = getAuthUser(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = ShipmentStatusSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
    }
    const updated = await StaffOrdersService.updateShipmentStatus(id, parsed.data.status);
    return ok(updated);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to update shipment", undefined, e?.status ?? 500);
  }
});


router.post("/orders/:id/mark-returned", async (c) => {
    try {
      const staff = assertStaff(c);
      const id = c.req.param("id");
  
      const order = await prismaClient.order.findUnique({ where: { id } });
      if (!order) return fail("NOT_FOUND","Order not found",undefined,404);
      if (order.status !== "DELIVERED") {
        return fail("INVALID_STATE","Only delivered orders can be marked returned",undefined,400);
      }
  
      await prismaClient.order.update({ where: { id }, data: { status: "RETURNED" } });
  
      const items = await prismaClient.orderItem.findMany({ where: { orderId: id } });
      for (const item of items) {
        await InventoryService.adjust({
          variantId: item.variantId,
          delta: item.quantity,
          reason: "RETURN",
          refType: "ORDER",
          refId: id,
          note: "Marked returned by staff",
          actorUserId: staff.id
        });
      }
  
      return ok({ returned: true });
    } catch (e:any) {
      return fail(e?.message || "UNKNOWN","Failed to mark returned",undefined,e?.status ?? 500);
    }
  });
  
  

export { router as staffOrdersRoutes };
