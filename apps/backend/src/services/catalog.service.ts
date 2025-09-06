import { prismaClient } from "@repo/db";
import { toPrismaPagination } from "@repo/utils/pagination";

export const CatalogService = {
    sports() {
        return prismaClient.sport.findMany({
            orderBy: {
                name: "asc"
            }
        })
    },

    categories(sport?: string) {
        if (sport) {
            return prismaClient.category.findMany({
                where: {
                    sport: {
                        slug: sport
                    }
                },
                orderBy: {
                    name: "asc"
                }
            });
        }
        return prismaClient.category.findMany({
            orderBy: {
                name: "asc"
            }
        })
    },

    subcategories(category?: string) {
        if (category) {
            return prismaClient.subcategory.findMany({
                where: {
                    category: {
                        slug: category
                    }
                },
                orderBy: {
                    name: "asc"
                }
            })
        }
        return prismaClient.subcategory.findMany({
            orderBy: {
                name: "asc"
            }
        })
    },

    async products(filters: {
        page?: number,
        limit?: number,
        q?: string,
        sport?: string,
        category?: string,
        subcategory?: string,
        brand?: string,
        inStock?: boolean,
        sort?: string; // e.g., "createdAt:desc" or "mrp:asc"
    }) {
        const {
            page = 1,
            limit = 20,
            q,
            sport,
            category,
            subcategory,
            brand,
            inStock,
            sort
        } = filters;

        const { skip, take } = toPrismaPagination(page, limit);

        const where: any = { isActive: true };

        if (q) {
            where.OR = [
                { title: { contains: q, mode: "insensitive" } },
                { tags: { has: q} }
            ];
        }

        if (sport) where.sport = { slug: sport };
        if (category) where.category = { slug: category };
        if (subcategory) where.subcategory = { slug: subcategory };
        if (brand) where.brand = { slug: brand}
        // inStock on variants
        const variantFilter = inStock
        ? { some: { isActive: true, stockQty: { gt: 0 } } }
        :{ some: { isActive: true } };

        let orderBy: any = { createdAt: "desc" as const };
        if (sort) {
            const [field, dir] = sort.split(":");
            orderBy = { [field || "createdAt"]: (dir === "asc" ? "asc" : "desc") };
        }

        const [items, total] = await Promise.all([
            prismaClient.product.findMany({
              where,
              include: {
                brand: true,
                sport: true,
                category: true,
                subcategory: true,
                variants: {
                  where: variantFilter.some ? (variantFilter as any).some : undefined,
                  select: {
                    id: true,
                    sku: true,
                    mrp: true,
                    salePrice: true,
                    stockQty: true,
                    isActive: true
                  },
                  take: 5
                },
                images: { orderBy: { position: "asc" }, take: 1 }
              },
              orderBy,
              skip,
              take
            }),
            prismaClient.product.count({ where })
          ]);

        return {
            items,
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
        };
    }
};