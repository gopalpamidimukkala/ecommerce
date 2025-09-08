import { Hono } from "hono";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { OrderService } from "../../../services/order.service";
import { InventoryService } from "../../../services/inventory.service";
import { prismaClient } from "packages/db";
import { assertCustomer } from "../../../libs/rbac";

const router = new Hono();

// GET /api/v1/user/orders
router.get("/orders", async (c) => {
  try {
    const u = assertCustomer(c);
    const orders = await OrderService.list(u.id);
    return ok(orders);
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to list orders", undefined, status);
  }
});

// GET /api/v1/user/orders/:id
router.get("/orders/:id", async (c) => {
  try {
    const u = assertCustomer(c);
    const id = c.req.param("id");
    const order = await OrderService.get(u.id, id);
    if (!order) {
      return fail("NOT_FOUND", "Order not found", undefined, 404);
    }
    return ok(order);
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to fetch order", undefined, status);
  }
});

router.post("/orders/:id/cancel", async (c) => {
    try {
      const u = assertCustomer(c);
      const orderId = c.req.param("id");
  
      const order = await prismaClient.order.findFirst({ where: { id: orderId, userId: u.id } });
      if (!order) return fail("NOT_FOUND","Order not found",undefined,404);
  
      if (!["PENDING","CONFIRMED"].includes(order.status)) {
        return fail("INVALID_STATE","Order can no longer be cancelled",undefined,400);
      }
  
      await prismaClient.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
  
      const items = await prismaClient.orderItem.findMany({ where: { orderId } });
      for (const item of items) {
        await InventoryService.adjust({
          variantId: item.variantId,
          delta: item.quantity,
          reason: "CANCELLED",
          refType: "ORDER",
          refId: orderId,
          note: "User-initiated cancellation",
          actorUserId: u.id
        });
      }
  
      return ok({ cancelled: true });
    } catch (e:any) {
      return fail(e?.message || "UNKNOWN","Failed to cancel order",undefined,e?.status ?? 500);
    }
});


export { router as orderRoutes };
