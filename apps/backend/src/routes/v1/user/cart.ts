import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { CartService } from "../../../services/cart.service";
import { assertCustomer } from "../../../libs/rbac";

const router = new Hono();

const AddSchema = z.object({
  variantId: z.string().regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    "Must be a valid UUID"
  ),
  qty: z.number().int().positive().max(10)
});

// GET /api/v1/user/cart
router.get("/cart", async (c) => {
  try {
    const u = assertCustomer(c);
    const data = await CartService.list(u.id);
    return ok(data);
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to fetch cart", undefined, status);
  }
});

// POST /api/v1/user/cart
router.post("/cart", async (c) => {
  try {
    const u = assertCustomer(c);
    const body = await c.req.json();
    const parsed = AddSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
    }

    const item = await CartService.add(u.id, parsed.data.variantId, parsed.data.qty);
    return ok(item, { status: 201 });
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to add to cart", undefined, status);
  }
});

// PUT /api/v1/user/cart/:variantId
router.put("/cart/:variantId", async (c) => {
  try {
    const u = assertCustomer(c);
    const variantId = c.req.param("variantId");
    const body = await c.req.json();
    const qty = Number(body.qty);

    if (!variantId || isNaN(qty)) {
      return fail("VALIDATION_ERROR", "Invalid input", undefined, 400);
    }

    const updated = await CartService.update(u.id, variantId, qty);
    return ok(updated);
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to update cart", undefined, status);
  }
});

// DELETE /api/v1/user/cart/:variantId
router.delete("/cart/:variantId", async (c) => {
  try {
    const u = assertCustomer(c);
    const variantId = c.req.param("variantId");
    if (!variantId) {
      return fail("VALIDATION_ERROR", "Missing variantId", undefined, 400);
    }
    const res = await CartService.remove(u.id, variantId);
    return ok(res);
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to remove from cart", undefined, status);
  }
});

// GET /api/v1/user/cart/summary
router.get("/cart/summary", async (c) => {
    try {
      const u = assertCustomer(c);
      const items = await CartService.list(u.id);
  
      // subtotal = sum of qty * price (price snapshot from cartItem)
      const subtotal = items.reduce((sum, item) => {
        return sum + Number(item.qty) * Number(item.price);
      }, 0);
  
      return ok({ items, subtotal });
    } catch (e: any) {
      const status = e?.status ?? 500;
      return fail(
        e?.message || "UNKNOWN",
        "Failed to fetch cart summary",
        undefined,
        status
      );
    }
});
  
export { router as cartRoutes };
