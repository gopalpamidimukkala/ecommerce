import { prismaClient } from "@repo/db";
import { deleteObject } from "packages/utils/src/r2";

function statusFor(qty?: number, low?: number) {
    if (qty === undefined) return undefined;
    if (qty <= 0) return "OUT_OF_STOCK";
    if (qty <= (low ?? 3)) return "LOW_STOCK";
    return "IN_STOCK";
}

// helper: create a unique slug by appending -2, -3, ...
async function ensureUniqueSlug(baseSlug: string) {
    let slug = baseSlug;
    let i = 1;
    while (true) {
      const exists = await prismaClient.product.findUnique({ where: { slug } });
      if (!exists) return slug;
      i += 1;
      slug = `${baseSlug}-${i}`;
    }
}

async function removeProductWithImages(productId: string) {
    return prismaClient.$transaction(async (tx) => {
      const imgs = await tx.productImage.findMany({ where: { productId }, select: { id: true, r2Key: true } });
      await tx.productImage.deleteMany({ where: { productId } });
      await tx.productVariant.deleteMany({ where: { productId } }); // ensure no dangling variants
      const res = await tx.product.delete({ where: { id: productId } });
  
      // best-effort R2 cleanup
      for (const im of imgs) {
        try { await deleteObject(im.r2Key); } catch {}
      }
      return res;
    });
}

async function removeVariantWithImages(variantId: string) {
    return prismaClient.$transaction(async (tx) => {
      const imgs = await tx.productImage.findMany({ where: { variantId }, select: { id: true, r2Key: true } });
      await tx.productImage.deleteMany({ where: { variantId } });
      const res = await tx.productVariant.delete({ where: { id: variantId } });
  
      for (const im of imgs) {
        try { await deleteObject(im.r2Key); } catch {}
      }
      return res;
    });
}


type ListParams = {
  q?: string;
  sportId?: string;
  categoryId?: string;
  subcategoryId?: string;
  brandId?: string;
  isActive?: boolean;
  page: number;
  limit: number;
};

export const AdminProductsService = {
  async list(params: ListParams) {
    const { q, sportId, categoryId, subcategoryId, brandId, isActive, page, limit } = params;
    const where: any = {};
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
        { brand: { name: { contains: q, mode: "insensitive" } } }
      ];
    }
    if (sportId) where.sportId = sportId;
    if (categoryId) where.categoryId = categoryId;
    if (subcategoryId) where.subcategoryId = subcategoryId;
    if (brandId) where.brandId = brandId;
    if (typeof isActive === "boolean") where.isActive = isActive;

    const [items, total] = await Promise.all([
      prismaClient.product.findMany({
        where,
        select: {
          id: true, title: true, slug: true, isActive: true,
          brand: { select: { id: true, name: true } },
          sport: { select: { id: true, name: true } },
          category: { select: { id: true, name: true } },
          subcategory: { select: { id: true, name: true } },
          images: { select: { r2Key: true, position: true }, orderBy: { position: "asc" }, take: 1 },
          _count: { select: { variants: true } }
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit
      }),
      prismaClient.product.count({ where })
    ]);

    return { items, total, page, limit };
  },

  get(id: string) {
    return prismaClient.product.findUnique({
      where: { id },
      include: {
        brand: true, sport: true, category: true, subcategory: true, taxClass: true,
        images: { orderBy: { position: "asc" } },
        variants: { orderBy: { createdAt: "desc" }, include: { taxClass: true } }
      }
    });
  },

  async create(data: {
    title: string;
    slug: string;
    brandId?: string | null;
    sportId?: string | null;
    categoryId?: string | null;
    subcategoryId?: string | null;
    description?: string | null;
    highlights?: string[];
    tags?: string[];
    seoTitle?: string | null;
    seoDescription?: string | null;
    taxClassId?: string | null;
    specs?: any;
  }) {

    // 1) Duplicate guard: same title + same brand → conflict
    const dup = await prismaClient.product.findFirst({
        where: {
          brandId: data.brandId ?? undefined,
          title: { equals: data.title, mode: "insensitive" }
        },
        select: { id: true, slug: true }
      });
    if (dup) {
        const err = new Error("PRODUCT_DUPLICATE_USE_VARIANTS");
        (err as any).status = 409; // Conflict
        throw err;
    }
  
      // 2) Unique slug
    const slug = await ensureUniqueSlug(data.slug);
  
      // 3) Create
    return prismaClient.product.create({
      data: {
        title: data.title,
        slug,
        brandId: data.brandId ?? null,
        sportId: data.sportId ?? null,
        categoryId: data.categoryId ?? null,
        subcategoryId: data.subcategoryId ?? null,
        description: data.description ?? null,
        highlights: data.highlights ?? [],
        tags: data.tags ?? [],
        seoTitle: data.seoTitle ?? null,
        seoDescription: data.seoDescription ?? null,
        taxClassId: data.taxClassId ?? null,
        specs: data.specs ?? {},
        isActive: true,
      },
    });
  },

  update(
    id: string,
    data: Partial<{
      title: string;
      slug: string;
      brandId?: string | null;
      sportId?: string | null;
      categoryId?: string | null;
      subcategoryId?: string | null;
      description?: string | null;
      highlights?: string[];
      tags?: string[];
      seoTitle?: string | null;
      seoDescription?: string | null;
      taxClassId?: string | null;
      specs?: any;
      isActive?: boolean;
    }>
  ) {
    // omit undefined keys to avoid Prisma complaining
    const patch = Object.fromEntries(
      Object.entries(data).filter(([, v]) => v !== undefined)
    ) as any;

    // ensure nullable FKs are null when explicitly sent as null
    if ("brandId" in patch) patch.brandId = patch.brandId ?? null;
    if ("sportId" in patch) patch.sportId = patch.sportId ?? null;
    if ("categoryId" in patch) patch.categoryId = patch.categoryId ?? null;
    if ("subcategoryId" in patch) patch.subcategoryId = patch.subcategoryId ?? null;
    if ("taxClassId" in patch) patch.taxClassId = patch.taxClassId ?? null;
    if ("seoTitle" in patch) patch.seoTitle = patch.seoTitle ?? null;
    if ("seoDescription" in patch) patch.seoDescription = patch.seoDescription ?? null;
    if ("description" in patch) patch.description = patch.description ?? null;

    return prismaClient.product.update({ where: { id }, data: patch });
  },

  setActive(id: string, isActive: boolean) {
    return prismaClient.product.update({ where: { id }, data: { isActive } });
  },

  // -------- Variants --------
  createVariant(productId: string, data: {
    sku: string;
    barcode?: string | null;
    size?: string | null;
    color?: string | null;
    otherOption?: string | null;
    currency?: string;
    mrp: any;
    salePrice?: any | null;
    taxClassId?: string | null;
    stockQty?: number;
    lowStockLevel?: number;
    weightGrams?: number | null;
    dimensionsCm?: any | null;
    isActive?: boolean;
  }) {
    return prismaClient.productVariant.create({
      data: {
        productId,
        sku: data.sku,
        barcode: data.barcode ?? null,
        size: data.size ?? null,
        color: data.color ?? null,
        otherOption: data.otherOption ?? null,
        currency: data.currency ?? "INR",
        mrp: data.mrp,
        salePrice: data.salePrice ?? null,
        taxClassId: data.taxClassId ?? null,
        stockQty: data.stockQty ?? 0,
        lowStockLevel: data.lowStockLevel ?? 3,
        weightGrams: data.weightGrams ?? null,
        dimensionsCm: data.dimensionsCm ?? null,
        isActive: data.isActive ?? true,
        status: "OUT_OF_STOCK"
      }
    });
  },

  updateVariant(id: string, data: Partial<{
    sku: string;
    barcode?: string | null;
    size?: string | null;
    color?: string | null;
    otherOption?: string | null;
    currency?: string;
    mrp: any;
    salePrice?: any | null;
    taxClassId?: string | null;
    stockQty?: number;
    lowStockLevel?: number;
    weightGrams?: number | null;
    dimensionsCm?: any | null;
    isActive?: boolean;
  }>) {
    const patch: any = Object.fromEntries(Object.entries(data).filter(([,v]) => v !== undefined));
    if (patch.stockQty !== undefined) {
        patch.status = statusFor(patch.stockQty, patch.lowStockLevel ?? undefined);
    }
    return prismaClient.productVariant.update({ where: { id }, data: patch });
  },

  async deleteVariant(variantId: string) {
    // Has this variant ever been used?
    const used = await prismaClient.orderItem.count({ where: { variantId } });
    if (used > 0) {
      // Can't delete; just deactivate (keep images for history/admin preview)
      const updated = await prismaClient.productVariant.update({
        where: { id: variantId },
        data: { isActive: false }
      });
      return { deleted: false, deactivated: true, id: updated.id };
    }

    // Not used → delete variant and its images (parity with product delete)
    return await prismaClient.$transaction(async (tx) => {
      const imgs = await tx.productImage.findMany({
        where: { variantId },
        select: { id: true, r2Key: true }
      });

      await tx.productImage.deleteMany({ where: { variantId } });
      const res = await tx.productVariant.delete({ where: { id: variantId } });

      // best-effort R2 cleanup (don’t fail tx because of storage errors)
      for (const im of imgs) {
        try { await deleteObject(im.r2Key); } catch {}
      }

      return { deleted: true, deactivated: false, id: res.id };
    });
  },

  remove: removeProductWithImages,

  removeVariant: removeVariantWithImages

};
