import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { AdminTaxonomyService } from "../../../services/admin-taxonomy.service";
import { toSlug } from "../../../libs/slug";

const router = new Hono();

function assertAdmin(c: any) {
  const u = getAuthUser(c);
  if (u.role !== "ADMIN" && u.role !== "STAFF") {
    const err = new Error("FORBIDDEN");
    (err as any).status = 403;
    throw err;
  }
}

// ======= Schemas =======
const NameSchema = z.object({ name: z.string().min(2) });
const SportCreate = NameSchema;
const SportUpdate = NameSchema.partial();

const CategoryCreate = z.object({
  sportId: z.string().regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    "Must be a valid UUID"
  ),
  name: z.string().min(2)
});
const CategoryUpdate = NameSchema.partial();

const SubcategoryCreate = z.object({
  categoryId: z.string().regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    "Must be a valid UUID"
  ),
  name: z.string().min(2)
});
const SubcategoryUpdate = NameSchema.partial();

const BrandCreate = z.object({
  name: z.string().min(2),
  slug: z.string().optional(), // allow manual override
  logoUrl: z.string().regex(/^https?:\/\/.+/).optional()
});
const BrandUpdate = BrandCreate.partial();

// ======= Sports =======
router.get("/sports", async (c) => {
  try {
    assertAdmin(c);
    const data = await AdminTaxonomyService.listSports();
    return ok(data);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to list sports", undefined, e?.status ?? 500);
  }
});

router.post("/sports", async (c) => {
  try {
    assertAdmin(c);
    const body = await c.req.json();
    const parsed = SportCreate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);
    const slug = toSlug(parsed.data.name);
    const sport = await AdminTaxonomyService.createSport({ name: parsed.data.name, slug });
    return ok(sport, { status: 201 });
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to create sport", undefined, e?.status ?? 500);
  }
});

router.put("/sports/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = SportUpdate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);
    const data: any = parsed.data;
    if (data.name) data.slug = toSlug(data.name);
    const sport = await AdminTaxonomyService.updateSport(id, data);
    return ok(sport);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to update sport", undefined, e?.status ?? 500);
  }
});

router.delete("/sports/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const res = await AdminTaxonomyService.deleteSport(id);
    return ok(res);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to delete sport", undefined, e?.status ?? 500);
  }
});

// ======= Categories =======
router.get("/categories", async (c) => {
  try {
    assertAdmin(c);
    const sportId = new URL(c.req.url).searchParams.get("sportId") || undefined;
    const data = await AdminTaxonomyService.listCategories(sportId);
    return ok(data);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to list categories", undefined, e?.status ?? 500);
  }
});

router.post("/categories", async (c) => {
  try {
    assertAdmin(c);
    const body = await c.req.json();
    const parsed = CategoryCreate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);
    const slug = toSlug(parsed.data.name);
    const cat = await AdminTaxonomyService.createCategory({ ...parsed.data, slug });
    return ok(cat, { status: 201 });
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to create category", undefined, e?.status ?? 500);
  }
});

router.put("/categories/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = CategoryUpdate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);
    const data: any = parsed.data;
    if (data.name) data.slug = toSlug(data.name);
    const cat = await AdminTaxonomyService.updateCategory(id, data);
    return ok(cat);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to update category", undefined, e?.status ?? 500);
  }
});

router.delete("/categories/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const res = await AdminTaxonomyService.deleteCategory(id);
    return ok(res);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to delete category", undefined, e?.status ?? 500);
  }
});

// ======= Subcategories =======
router.get("/subcategories", async (c) => {
  try {
    assertAdmin(c);
    const categoryId = new URL(c.req.url).searchParams.get("categoryId") || undefined;
    const data = await AdminTaxonomyService.listSubcategories(categoryId);
    return ok(data);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to list subcategories", undefined, e?.status ?? 500);
  }
});

router.post("/subcategories", async (c) => {
  try {
    assertAdmin(c);
    const body = await c.req.json();
    const parsed = SubcategoryCreate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);
    const slug = toSlug(parsed.data.name);
    const sub = await AdminTaxonomyService.createSubcategory({ ...parsed.data, slug });
    return ok(sub, { status: 201 });
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to create subcategory", undefined, e?.status ?? 500);
  }
});

router.put("/subcategories/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = SubcategoryUpdate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);
    const data: any = parsed.data;
    if (data.name) data.slug = toSlug(data.name);
    const sub = await AdminTaxonomyService.updateSubcategory(id, data);
    return ok(sub);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to update subcategory", undefined, e?.status ?? 500);
  }
});

router.delete("/subcategories/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const res = await AdminTaxonomyService.deleteSubcategory(id);
    return ok(res);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to delete subcategory", undefined, e?.status ?? 500);
  }
});

// ======= Brands =======
router.get("/brands", async (c) => {
  try {
    assertAdmin(c);
    const data = await AdminTaxonomyService.listBrands();
    return ok(data);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to list brands", undefined, e?.status ?? 500);
  }
});

router.post("/brands", async (c) => {
  try {
    assertAdmin(c);
    const body = await c.req.json();
    const parsed = BrandCreate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);
    const slug = parsed.data.slug ? toSlug(parsed.data.slug) : toSlug(parsed.data.name);
    const brand = await AdminTaxonomyService.createBrand({
      name: parsed.data.name,
      slug,
      logoUrl: parsed.data.logoUrl ?? null
    });
    return ok(brand, { status: 201 });
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to create brand", undefined, e?.status ?? 500);
  }
});

router.put("/brands/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = BrandUpdate.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid", parsed.error.issues, 400);
    const data: any = parsed.data;
    if (data.slug) data.slug = toSlug(data.slug);
    if (data.name && !data.slug) data.slug = toSlug(data.name);
    const brand = await AdminTaxonomyService.updateBrand(id, data);
    return ok(brand);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to update brand", undefined, e?.status ?? 500);
  }
});

router.delete("/brands/:id", async (c) => {
  try {
    assertAdmin(c);
    const id = c.req.param("id");
    const res = await AdminTaxonomyService.deleteBrand(id);
    return ok(res);
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to delete brand", undefined, e?.status ?? 500);
  }
});

export { router as adminTaxonomyRoutes };
