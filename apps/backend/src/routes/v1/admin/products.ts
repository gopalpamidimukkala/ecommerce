import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { AdminProductsService } from "../../../services/admin-products.service";
import { toSlug } from "../../../libs/slug";
import { assertAdmin } from "../../../libs/rbac";

const router = new Hono();
const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i, "Invalid UUID");


// ------- Schemas -------
const ProductCreate = z.object({
  title: z.string().min(2),
  brandId: uuid.optional(),
  sportId: uuid.optional(),
  categoryId: uuid.optional(),
  subcategoryId: uuid.optional(),
  description: z.string().optional(),
  highlights: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  taxClassId: uuid.optional(),
  specs: z.record(z.string(), z.unknown()).optional(),
});

const ProductUpdate = ProductCreate.partial().extend({
  isActive: z.boolean().optional()
});

const VariantCreate = z.object({
  sku: z.string().min(1),
  barcode: z.string().optional(),
  size: z.string().optional(),
  color: z.string().optional(),
  otherOption: z.string().optional(),
  currency: z.string().optional(),
  mrp: z.number().positive(),
  salePrice: z.number().positive().optional(),
  taxClassId: uuid.optional(),
  stockQty: z.number().int().nonnegative().optional(),
  lowStockLevel: z.number().int().nonnegative().optional(),
  weightGrams: z.number().int().positive().optional(),
  dimensionsCm: z
    .object({ l: z.number().optional(), w: z.number().optional(), h: z.number().optional() })
    .optional(), 
  isActive: z.boolean().optional()
});

const VariantUpdate = VariantCreate.partial();

// ------- List products -------
router.get("/products", async (c) => {
  try {
    assertAdmin(c);
    const url = new URL(c.req.url);
    const data = await AdminProductsService.list({
      q: url.searchParams.get("q") || undefined,
      sportId: url.searchParams.get("sportId") || undefined,
      categoryId: url.searchParams.get("categoryId") || undefined,
      subcategoryId: url.searchParams.get("subcategoryId") || undefined,
      brandId: url.searchParams.get("brandId") || undefined,
      isActive: url.searchParams.get("isActive") === null ? undefined : url.searchParams.get("isActive") === "true",
      page: Number(url.searchParams.get("page") || 1),
      limit: Number(url.searchParams.get("limit") || 20)
    });
    return ok(data);
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to create product", undefined, status);
  }
});

// ------- Get one -------
router.get("/products/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const product = await AdminProductsService.get(id);
    if (!product) return fail("NOT_FOUND", "Product not found", undefined, 404);
    return ok(product);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to fetch product", undefined, e?.status ?? 500);
  }
});

// ------- Create product -------
router.post("/products", async (c) => {
  try {
    assertAdmin(c);
    const body = await c.req.json();
    const parsed = ProductCreate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);

    const slug = toSlug(parsed.data.title);
    const created = await AdminProductsService.create({
      ...parsed.data,
      slug,
      description: parsed.data.description ?? null,
      seoTitle: parsed.data.seoTitle ?? null,
      seoDescription: parsed.data.seoDescription ?? null,
      taxClassId: parsed.data.taxClassId ?? null,
      specs: parsed.data.specs ?? {}
    });
    return ok(created, { status: 201 });
  } catch (e: any) {
    // e.g., unique(slug) violation
    return fail(e?.message || "UNKNOWN", "Failed to create product", undefined, e?.status ?? 500);
  }
});

// ------- Update product -------
router.put("/products/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = ProductUpdate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);

    const data: any = parsed.data;
    if (data.title && !data.slug) data.slug = toSlug(data.title);

    const updated = await AdminProductsService.update(id, data);
    return ok(updated);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to update product", undefined, e?.status ?? 500);
  }
});

// ------- Toggle active -------
router.patch("/products/:id/active", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = z.object({ isActive: z.boolean() }).safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);

    const updated = await AdminProductsService.setActive(id, parsed.data.isActive);
    return ok(updated);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to set active", undefined, e?.status ?? 500);
  }
});

// ------- Create variant -------
router.post("/products/:id/variants", async (c) => {
  try {
    assertAdmin(c);
    const productId = c.req.param("id");
    const body = await c.req.json();
    const parsed = VariantCreate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);

    const variant = await AdminProductsService.createVariant(productId, parsed.data);
    return ok(variant, { status: 201 });
  } catch (e: any) {
    // unique(sku) conflict, etc.
    return fail(e?.message || "UNKNOWN", "Failed to create variant", undefined, e?.status ?? 500);
  }
});

// ------- Update variant -------
router.put("/variants/:variantId", async (c) => {
  try {
    assertAdmin(c);
    const variantId = c.req.param("variantId");
    const body = await c.req.json();
    const parsed = VariantUpdate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);

    const updated = await AdminProductsService.updateVariant(variantId, parsed.data);
    return ok(updated);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to update variant", undefined, e?.status ?? 500);
  }
});

// ------- Delete variant (or deactivate if used) -------
router.delete("/variants/:variantId", async (c) => {
  try {
    assertAdmin(c);
    const variantId = c.req.param("variantId");
    const res = await AdminProductsService.deleteVariant(variantId);
    return ok(res);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to delete variant", undefined, e?.status ?? 500);
  }
});

router.delete("/products/:id", async (c) => {
    try {
      assertAdmin(c);
      const id = c.req.param("id");
      const res = await AdminProductsService.remove(id);
      return ok({ deleted: true, id: res.id });
    } catch (e:any) {
      return fail(e?.message || "UNKNOWN", "Failed to delete product", undefined, e?.status ?? 500);
    }
});
  

export { router as adminProductsRoutes };
