import { Hono } from "hono";
import { CatalogService } from "../../../services/catalog.service";
import { ok, fail } from "../../../libs/responses";
import { CatalogFilters } from "@repo/types/catalog";

export const catalog = new Hono()

// GET /api/v1/catalog/sports
catalog.get("/catalog/sports", async (c) => {
    const data = await CatalogService.sports();
    return ok(data);
})

// GET /api/v1/catalog/categories?sport=badminton
catalog.get("/catalog/categories", async (c) => {
    const sport = c.req.query("sport") || undefined;
    const data = await CatalogService.categories(sport);
    return ok(data);
} )

// GET /api/v1/catalog/subcategories?category=rackets
catalog.get("/catalog/subcategories", async (c) => {
    const categories = c.req.query("category") || undefined;
    const data = await CatalogService.subcategories(categories);
    return ok(data)
})

// GET /api/v1/products?sport=&category=&q=&page=&limit=&sort=&inStock=true
catalog.get("/products", async (c) => {
    const url = new URL(c.req.url);
    const parsed = CatalogFilters.safeParse(Object.fromEntries(url.searchParams));

    if (!parsed.success) {
       console.error("CatalogFilters validation error:", parsed.error.format());
       return fail("VALIDATION_ERROR", "Invalid query", parsed.error.format(), 400);
    }

    const data = await CatalogService.products(parsed.data);
    return ok(data);
})