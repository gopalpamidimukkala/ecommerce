import { Hono } from "hono";
import { CatalogService } from "../../../services/catalog.service";
import { ok, fail } from "../../../libs/responses";
import { CatalogFilters } from "@repo/types/catalog";
import { PublicProductsService } from "../../../services/public-products.service";
import { PublicProductFilters } from "@repo/types/catalog";

export const catalog = new Hono()

// GET /api/v1/catalog/sports
catalog.get("/catalog/sports", async (c) => {
    try {
      const data = await CatalogService.sports();
      // cache a bit
      c.header("Cache-Control", "public, max-age=300");
      return ok(data);
    } catch (e: any) {
      return fail(e?.message || "UNKNOWN", "Failed to fetch sports", undefined, 500);
    }
});

// GET /api/v1/catalog/categories?sport=badminton
catalog.get("/catalog/categories", async (c) => {
    try {
      const sport = c.req.query("sport") || undefined;
      const data = await CatalogService.categories(sport);
      c.header("Cache-Control", "public, max-age=300");
      return ok(data);
    } catch (e: any) {
      return fail(e?.message || "UNKNOWN", "Failed to fetch categories", undefined, 500);
    }
});

// GET /api/v1/catalog/subcategories?category=rackets
catalog.get("/catalog/subcategories", async (c) => {
    try {
      const category = c.req.query("category") || undefined;
      const data = await CatalogService.subcategories(category);
      c.header("Cache-Control", "public, max-age=300");
      return ok(data);
    } catch (e: any) {
      return fail(e?.message || "UNKNOWN", "Failed to fetch subcategories", undefined, 500);
    }
});

// GET /api/v1/products?sport=&category=&subcategory=&brand=&q=&minPrice=&maxPrice=&inStock=&page=&limit=&sort=
catalog.get("/products", async (c) => {
    try {
      const url = new URL(c.req.url);
      const params = Object.fromEntries(url.searchParams);
  
      const parsed = PublicProductFilters.safeParse(params);
      if (!parsed.success) {
        return fail("VALIDATION_ERROR", "Invalid query", parsed.error.issues, 400);
      }
  
      const data = await PublicProductsService.list(parsed.data);
      c.header("Cache-Control", "public, max-age=30");
      return ok(data);
    } catch (e: any) {
      return fail(e?.message || "UNKNOWN", "Failed to fetch products", undefined, 500);
    }
});

// GET /api/v1/products/:slug
catalog.get("/products/:slug", async (c) => {
    try {
      const slug = c.req.param("slug");
      const product = await PublicProductsService.getBySlug(slug);
      if (!product) return fail("NOT_FOUND", "Product not found", undefined, 404);
  
      c.header("Cache-Control", "public, max-age=60");
      return ok(product);
    } catch (e: any) {
      return fail(e?.message || "UNKNOWN", "Failed to fetch product", undefined, 500);
    }
});