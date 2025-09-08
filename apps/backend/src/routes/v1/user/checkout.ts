import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { CheckoutService } from "../../../services/checkout.service";

const router = new Hono();

const PreviewSchema = z.object({
  couponCode: z.string().optional()
});

const PlaceSchema = z.object({
    billingAddressId: z.string().regex(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
        "Must be a valid BILLING UUID"
      ),
    shippingAddressId: z.string().regex(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
        "Must be a valid SHIPPING UUID"
      ),
    couponCode: z.string().optional(),
    paymentMethod: z.enum(["DUMMY", "COD", "RAZORPAY"])
});

// POST /api/v1/user/checkout/preview
router.post("/checkout/preview", async (c) => {
  try {
    const u = getAuthUser(c);
    const body = await c.req.json();
    const parsed = PreviewSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
    }

    const quote = await CheckoutService.preview(u.id, parsed.data);
    return ok(quote);
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to preview checkout", undefined, status);
  }
});

// POST /api/v1/user/checkout/place
router.post("/checkout/place", async (c) => {
    try {
      const u = getAuthUser(c);
      const body = await c.req.json();
      const parsed = PlaceSchema.safeParse(body);
      if (!parsed.success) {
        return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
      }
  
      const res = await CheckoutService.place(u.id, parsed.data);
      return ok(res, { status: 201 });
    } catch (e: any) {
      const status = e?.status ?? 500;
      return fail(e?.message || "UNKNOWN", "Failed to place order", undefined, status);
    }
});


export { router as checkoutRoutes };
