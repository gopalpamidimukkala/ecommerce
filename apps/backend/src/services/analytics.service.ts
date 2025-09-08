import { prismaClient } from "@repo/db";

type Interval = "day" | "week" | "month";

export const AnalyticsService = {
  // Orders & revenue (time series)
  async ordersRevenue(from: Date, to: Date, interval: Interval = "day") {
    const bucket = interval === "day" ? "day" : interval === "week" ? "week" : "month";
    // Use Postgres date_trunc with $queryRaw for efficient grouping
    const rows = await prismaClient.$queryRaw<
      { bucket: string; orders: number; revenue: string }[]
    >`
      SELECT to_char(date_trunc(${bucket}, "createdAt"), 
             CASE WHEN ${bucket} = 'day' THEN 'YYYY-MM-DD' 
                  WHEN ${bucket} = 'week' THEN 'IYYY-IW' 
                  ELSE 'YYYY-MM' END) AS bucket,
             COUNT(*) AS orders,
             COALESCE(SUM("grandTotal"), 0) AS revenue
      FROM "Order"
      WHERE "createdAt" >= ${from} AND "createdAt" < ${to}
        AND "status" IN ('CONFIRMED','PACKED','SHIPPED','DELIVERED','RETURNED')
      GROUP BY 1
      ORDER BY 1;
    `;
    // revenue is text/decimal from SQL; map to number
    return rows.map(r => ({ bucket: r.bucket, orders: Number(r.orders), revenue: Number(r.revenue) }));
  },

  // Top products by quantity/revenue
  async topProducts(from: Date, to: Date, limit = 10) {
    const rows = await prismaClient.$queryRaw<
      { productId: string; title: string; qty: number; revenue: string }[]
    >`
      SELECT oi."productId" AS "productId",
             p."title" AS "title",
             SUM(oi."quantity") AS qty,
             COALESCE(SUM(oi."lineTotal"),0) AS revenue
      FROM "OrderItem" oi
      JOIN "Order" o ON o.id = oi."orderId"
      JOIN "Product" p ON p.id = oi."productId"
      WHERE o."createdAt" >= ${from} AND o."createdAt" < ${to}
        AND o."status" IN ('CONFIRMED','PACKED','SHIPPED','DELIVERED','RETURNED')
      GROUP BY 1,2
      ORDER BY qty DESC
      LIMIT ${limit};
    `;
    return rows.map(r => ({ productId: r.productId, title: r.title, qty: Number(r.qty), revenue: Number(r.revenue) }));
  },

  // Top categories by quantity/revenue
  async topCategories(from: Date, to: Date, limit = 10) {
    const rows = await prismaClient.$queryRaw<
      { categoryId: string | null; category: string | null; qty: number; revenue: string }[]
    >`
      SELECT p."categoryId" AS "categoryId",
             c."name" AS category,
             SUM(oi."quantity") AS qty,
             COALESCE(SUM(oi."lineTotal"),0) AS revenue
      FROM "OrderItem" oi
      JOIN "Order" o ON o.id = oi."orderId"
      JOIN "Product" p ON p.id = oi."productId"
      LEFT JOIN "Category" c ON c.id = p."categoryId"
      WHERE o."createdAt" >= ${from} AND o."createdAt" < ${to}
        AND o."status" IN ('CONFIRMED','PACKED','SHIPPED','DELIVERED','RETURNED')
      GROUP BY 1,2
      ORDER BY qty DESC
      LIMIT ${limit};
    `;
    return rows.map(r => ({
      categoryId: r.categoryId, category: r.category ?? "Uncategorized",
      qty: Number(r.qty), revenue: Number(r.revenue)
    }));
  },

  // Low stock list
  async lowStock(threshold = 3, opts?: { sportId?: string; brandId?: string }) {
    return prismaClient.productVariant.findMany({
      where: {
        OR: [{ status: "LOW_STOCK" }, { status: "OUT_OF_STOCK" }],
        ...(opts?.sportId ? { product: { sportId: opts.sportId } } : {}),
        ...(opts?.brandId ? { product: { brandId: opts.brandId } } : {})
      },
      select: {
        id: true, sku: true, stockQty: true, lowStockLevel: true, status: true,
        product: { select: { id: true, title: true, slug: true, brand: { select: { name: true } } } }
      },
      orderBy: [{ status: "asc" }, { stockQty: "asc" }]
    });
  }
  
};
