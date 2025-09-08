import { optional, size, z } from "zod"
import { PageQuery, BoolFromQuery } from "./common"

export const CatalogFilters = PageQuery.extend({
    sport: z.string().optional(),
    category: z.string().optional(),
    subcategory: z.string().optional(),
    brand: z.string().optional(),
    inStock: BoolFromQuery,  
    minPrice: z.preprocess(v => v === undefined ? undefined : Number(v), z.number().nonnegative().optional()),
  maxPrice: z.preprocess(v => v === undefined ? undefined : Number(v), z.number().nonnegative().optional())
})

export type CatalogFilters = z.infer<typeof CatalogFilters>

export const CreateProduct = z.object({
    title: z.string().min(2),
    slug: z.string().min(2),
    brandId: z.uuid().optional(),
    sportId: z.uuid().optional(),
    categoryId: z.uuid().optional(),
    subcategoryId: z.uuid().optional(),
    description: z.string().optional(),
    highlights: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    taxClassId: z.uuid().optional(),
    specs: z.record(z.string(), z.unknown()).default({})
});

export type CreateProduct = z.infer<typeof CreateProduct>;

export const CreateVariant = z.object({
    productId: z.uuid(),
    sku: z.string().min(1),
    barcode: z.string().optional(),
    size: z.string().optional(),
    color: z.string().optional(),
    otherOption:z.string().optional(),
    currency: z.string().default("INR"),
    mrp: z.number().nonnegative(),
    salePrice: z.number().nonnegative().optional(),
    taxClassId: z.uuid().optional(),
    stockQty: z.number().int().min(0).default(0),
    lowStockLevel: z.number().int().min(0).default(3),
    weightGrams: z.number().int().min(0).optional(),
    dimensionsCm: z.record(z.string(), z.number()).optional(),
    isActive: z.boolean().default(true)
})

const SortEnum = z.enum([
    "createdAt:desc",
    "createdAt:asc",
    "price:asc",
    "price:desc",
    "title:asc",
    "title:desc",
  ]);

export const PublicProductFilters = z.object({
    q: z.string().optional(),
    sport: z.string().optional(),
    category: z.string().optional(),
    subcategory: z.string().optional(),
    brand: z.string().optional(), // brand slug or id? we’ll support slug
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    inStock: z.coerce.boolean().optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(60).default(12),
    sort: SortEnum.default("createdAt:desc"),
});  

export type CreateVariant = z.infer<typeof CreateVariant>