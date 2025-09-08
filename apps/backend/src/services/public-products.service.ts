import { prismaClient } from "@repo/db";
import { publicUrl } from "@repo/utils/r2";

function pickMainImage(images: { r2Key: string; position: number }[]) {
  if (!images?.length) return null;
  const key = images[0]!.r2Key;
  return publicUrl(key);
}

export const PublicProductsService = {
  async list(filters: {
    q?: string;
    sport?: string;
    category?: string;
    subcategory?: string;
    brand?: string;
    minPrice?: number;
    maxPrice?: number;
    inStock?: boolean;
    page: number;
    limit: number;
    sort: "createdAt:desc" | "createdAt:asc" | "price:asc" | "price:desc" | "title:asc" | "title:desc";
  }) {
    const { q, sport, category, subcategory, brand, minPrice, maxPrice, inStock, page, limit, sort } = filters;

    // Build where
    const where: any = { isActive: true };
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
        { tags: { hasSome: q.split(/\s+/).filter(Boolean) } },
      ];
    }
    // support slugs for taxonomy/brand
    if (sport) where.sport = { slug: sport };
    if (category) where.category = { slug: category };
    if (subcategory) where.subcategory = { slug: subcategory };
    if (brand) where.brand = { slug: brand };

    // Sorting mapping
    const orderBy: any = (() => {
      switch (sort) {
        case "createdAt:asc": return { createdAt: "asc" };
        case "price:asc": return { createdAt: "desc" }; // we’ll sort by price later in JS (needs variant min price)
        case "price:desc": return { createdAt: "desc" }; // same note
        case "title:asc": return { title: "asc" };
        case "title:desc": return { title: "desc" };
        default: return { createdAt: "desc" };
      }
    })();

    // Query products (+ minimal relations needed to compute prices/stock)
    const [items, total] = await Promise.all([
      prismaClient.product.findMany({
        where,
        include: {
          images: { select: { r2Key: true, position: true }, orderBy: { position: "asc" }, take: 1 },
          variants: {
            select: { mrp: true, salePrice: true, stockQty: true, isActive: true },
            where: { isActive: true }
          },
          brand: { select: { name: true, slug: true } },
          sport: { select: { name: true, slug: true } },
          category: { select: { name: true, slug: true } },
          subcategory: { select: { name: true, slug: true } }
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit
      }),
      prismaClient.product.count({ where })
    ]);

    // Compute min/max price, stock flag
    let rows = items.map(p => {
      const prices = (p.variants || []).map(v => Number(v.salePrice ?? v.mrp));
      const minPrice = prices.length ? Math.min(...prices) : null;
      const maxPrice = prices.length ? Math.max(...prices) : null;
      const inStockAny = (p.variants || []).some(v => v.isActive && v.stockQty > 0);

      return {
        id: p.id,
        slug: p.slug,
        title: p.title,
        brand: p.brand,
        sport: p.sport, category: p.category, subcategory: p.subcategory,
        image: pickMainImage(p.images),
        minPrice, maxPrice,
        inStock: inStockAny
      };
    });

    // Price filtering (needs computed minPrice)
    if (typeof minPrice === "number") {
      rows = rows.filter(r => r.minPrice !== null && (r.minPrice as number) >= minPrice);
    }
    if (typeof maxPrice === "number") {
      rows = rows.filter(r => r.minPrice !== null && (r.minPrice as number) <= maxPrice);
    }

    // In-stock filter (computed)
    if (inStock === true) rows = rows.filter(r => r.inStock);
    if (inStock === false) rows = rows.filter(r => !r.inStock);

    // Price sort (computed)
    if (sort === "price:asc") {
      rows.sort((a, b) => (a.minPrice ?? Infinity) - (b.minPrice ?? Infinity));
    } else if (sort === "price:desc") {
      rows.sort((a, b) => (b.minPrice ?? -Infinity) - (a.minPrice ?? -Infinity));
    }

    return {
      items: rows,
      total,
      page,
      limit
    };
  },

  async getBySlug(slug: string) {
    const p = await prismaClient.product.findUnique({
      where: { slug },
      include: {
        brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
        sport: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { position: "asc" } },
        variants: {
          orderBy: { createdAt: "asc" },
          include: { taxClass: { select: { hsnCode: true, gstRate: true } } },
          where: { isActive: true }
        }
      }
    });
    if (!p) return null;

    const images = p.images.map(img => ({
      id: img.id,
      alt: img.alt,
      url: publicUrl(img.r2Key),
      position: img.position
    }));

    const variants = p.variants.map(v => ({
      id: v.id,
      sku: v.sku,
      size: v.size, color: v.color, otherOption: v.otherOption,
      price: Number(v.salePrice ?? v.mrp),
      mrp: Number(v.mrp),
      salePrice: v.salePrice ? Number(v.salePrice) : null,
      stockQty: v.stockQty,
      inStock: v.stockQty > 0,
      tax: v.taxClass ? { hsnCode: v.taxClass.hsnCode, gstRate: Number(v.taxClass.gstRate) } : null
    }));

    const prices = variants.map(v => v.price);
    const minPrice = prices.length ? Math.min(...prices) : null;
    const maxPrice = prices.length ? Math.max(...prices) : null;
    const inStockAny = variants.some(v => v.inStock);

    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      description: p.description,
      highlights: p.highlights,
      specs: p.specs,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
      brand: p.brand,
      sport: p.sport, category: p.category, subcategory: p.subcategory,
      images,
      variants,
      minPrice, maxPrice,
      inStock: inStockAny,
      createdAt: p.createdAt
    };
  }
};
