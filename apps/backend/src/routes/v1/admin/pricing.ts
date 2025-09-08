import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { AdminPricingService } from "../../../services/admin-pricing.service";

const router = new Hono();
const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

function assertAdmin(c: any) {
  const u = getAuthUser(c);
  if (u.role !== "ADMIN" && u.role !== "STAFF") {
    const err = new Error("FORBIDDEN"); (err as any).status = 403; throw err;
  }
}

/* -------- TaxClass -------- */
const TaxCreate = z.object({
  name: z.string().optional(),
  hsnCode: z.string().optional(),
  gstRate: z.number().nonnegative(),
  cessRate: z.number().nonnegative().optional()
});
const TaxUpdate = TaxCreate.partial();

router.get("/tax-classes", async (c) => {
  try { assertAdmin(c); return ok(await AdminPricingService.listTaxClasses()); }
  catch (e:any){ return fail(e?.message||"UNKNOWN","Failed to list tax classes",undefined,e?.status??500); }
});

router.post("/tax-classes", async (c) => {
  try {
    assertAdmin(c);
    const body = await c.req.json();
    const parsed = TaxCreate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR","Invalid",parsed.error.issues,400);
    const created = await AdminPricingService.createTaxClass(parsed.data);
    return ok(created, { status: 201 });
  } catch(e:any){ return fail(e?.message||"UNKNOWN","Failed to create tax class",undefined,e?.status??500); }
});

router.put("/tax-classes/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = TaxUpdate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR","Invalid",parsed.error.issues,400);
    const updated = await AdminPricingService.updateTaxClass(id, parsed.data);
    return ok(updated);
  } catch(e:any){ return fail(e?.message||"UNKNOWN","Failed to update tax class",undefined,e?.status??500); }
});

router.delete("/tax-classes/:id", async (c) => {
  try { assertAdmin(c); return ok(await AdminPricingService.deleteTaxClass(c.req.param("id"))); }
  catch(e:any){ return fail(e?.message||"UNKNOWN","Failed to delete tax class",undefined,e?.status??500); }
});

/* -------- Coupons -------- */
const CouponCreate = z.object({
  code: z.string().min(2),
  description: z.string().optional(),
  percentOff: z.number().min(0).max(100).optional(),
  amountOff: z.number().min(0).optional(),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().optional(),
  maxRedemptions: z.number().int().positive().optional(),
  isActive: z.boolean().optional()
}).refine((v)=>!(v.percentOff && v.amountOff), { message: "Use either percentOff or amountOff" });

const CouponUpdate = CouponCreate.partial();

router.get("/coupons", async (c) => {
  try { assertAdmin(c); return ok(await AdminPricingService.listCoupons()); }
  catch (e:any){ return fail(e?.message||"UNKNOWN","Failed to list coupons",undefined,e?.status??500); }
});

router.post("/coupons", async (c) => {
    try {
        assertAdmin(c);
        const body = await c.req.json();
        const parsed = CouponCreate.safeParse(body);
        if (!parsed.success) return fail("VALIDATION_ERROR","Invalid",parsed.error.issues,400);
        const created = await AdminPricingService.createCoupon({
        ...parsed.data,
        startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : undefined,
        endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : undefined
        });
        return ok(created, { status: 201 });
    } catch(e:any){ 
        return fail(e?.message||"UNKNOWN","Failed to create coupon",undefined,e?.status??500);
    }
});

router.put("/coupons/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = CouponUpdate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR","Invalid",parsed.error.issues,400);
    const updated = await AdminPricingService.updateCoupon(id, {
      ...parsed.data,
      startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : undefined,
      endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : undefined
    });
    return ok(updated);
  } catch(e:any){ return fail(e?.message||"UNKNOWN","Failed to update coupon",undefined,e?.status??500); }
});

router.delete("/coupons/:id", async (c) => {
  try { assertAdmin(c); return ok(await AdminPricingService.deleteCoupon(c.req.param("id"))); }
  catch(e:any){ return fail(e?.message||"UNKNOWN","Failed to delete coupon",undefined,e?.status??500); }
});

export { router as adminPricingRoutes };
