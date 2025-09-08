import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user"
import { WishlistService } from "../../../services/wishlist.service";
import { assertCustomer } from "../../../libs/rbac";

const router = new Hono()

const AddSchema = z.object({
    variantId: z.string().regex(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
        "Must be a valid UUID"
      )
});

// GET /api/v1/user/wishlist
router.get("/wishlist", async (c) => {
    try {
        const u = assertCustomer(c);
        const data = await WishlistService.list(u.id);
        return ok(data);
      } catch (e: any) {
        const status = e?.status ?? 500;
        return fail(e?.message || "UNKNOWN", "Failed to fetch wishlist", undefined, status);
    }
})

// POST /api/v1/user/wishlist { variantId }
router.post("/wishlist", async (c) => {
    try{
        // console.log("headers:", Object.fromEntries(c.req.raw.headers));
        // const body = await c.req.json();
        // console.log("body =", body);

        const u = assertCustomer(c);
        const body = c.req.json();
        const parsed = AddSchema.safeParse(body)

        if (!parsed.success) {
            return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
        }

        const item = await WishlistService.add(u.id, parsed.data.variantId);
        return ok(item, { status: 201 });

    } catch(e: any) {
        const status = e?.status ?? 500;
        return fail(e?.message || "UNKNOWN", "Failed to add to wishlist", undefined, status);
    }
})

// DELETE /api/v1/user/wishlist/:variantId
router.delete("/wishlist/:variantId", async (c) => {
    try {
      const u = assertCustomer(c);
      const variantId = c.req.param("variantId");
      const parsed = z.string().uuid().safeParse(variantId);
      if (!parsed.success) {
        return fail("VALIDATION_ERROR", "Invalid variantId", parsed.error.issues, 400);
      }
  
      const res = await WishlistService.remove(u.id, parsed.data);
      return ok(res);
    } catch (e: any) {
      const status = e?.status ?? 500;
      return fail(e?.message || "UNKNOWN", "Failed to remove from wishlist", undefined, status);
    }
  });
  
export { router as wishlistRoutes };
  