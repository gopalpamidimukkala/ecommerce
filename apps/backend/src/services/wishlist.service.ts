import { prismaClient } from "packages/db";

export const WishlistService = {
    async getOrCreate(userId: string) {
        let wl = await prismaClient.wishlist.findFirst({ where: { userId }})

        if (!wl) {
            wl = await prismaClient.wishlist.create({ data: { userId }})
        }
        return wl
    },

    async list(userId: string) {
        const wl = await this.getOrCreate(userId)

        const items = await prismaClient.wishlistItem.findMany({
            where: { wishlistId: wl.id },
            include: {
              variant: {
                select: {
                  id: true,
                  sku: true,
                  mrp: true,
                  salePrice: true,
                  stockQty: true,
                  isActive: true,
                  product: {
                    select: {
                      id: true,
                      title: true,
                      slug: true,
                      brand: { select: { name: true, slug: true } },
                      images: { select: { r2Key: true, alt: true, position: true }, orderBy: { position: "asc" }, take: 1 }
                    }
                  }
                }
              }
            },
            orderBy: { createdAt: "desc" }
          });
      
          return { id: wl.id, items };
    },

    async add(userId: string, variantId: string) {
        const wl = await this.getOrCreate(userId) 

        const variant = await prismaClient.productVariant.findUnique({
            where: {
                id: variantId
            },
            select: {
                id: true,
                isActive: true
            }
        })

        if (!variant || !variant.isActive) {
            const err = new Error("VARIANT_INACTIVE_OR_NOT_FOUND");
            (err as any).status = 404
            throw err
        }

        // unique(wishlistId, variantId) is enforced at DB level
        // create or ignore if already present
        try {
            const item = await prismaClient.wishlistItem.create({
                data: {
                    wishlistId: wl.id,
                    variantId
                }
            });
            return item;
        } catch (e: any) {
            // conflict → return existing shape
            const item = await prismaClient.wishlistItem.findFirst({
                where: {
                    wishlistId: wl.id,
                    variantId
                }
            });
            return item!;
        }
    },

    async remove(userId: string, variantId: string) {
        const wl = await this.getOrCreate(userId)

        await prismaClient.wishlistItem.deleteMany({
            where: {
                wishlistId: wl.id,
                variantId
            }
        })
    }
}