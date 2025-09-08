import { prismaClient } from "@repo/db";

export const CartService = {
  async getOrCreate(userId: string) {
    let cart = await prismaClient.cart.findFirst({ where: { userId } });
    if (!cart) {
      cart = await prismaClient.cart.create({ data: { userId } });
    }
    return cart;
  },

  async list(userId: string) {
    const cart = await this.getOrCreate(userId);
    return prismaClient.cartItem.findMany({
      where: { cartId: cart.id },
      include: {
        variant: {
          include: {
            product: {
              select: {
                id: true,
                title: true,
                slug: true,
                brand: { select: { name: true } },
                images: {
                  select: { r2Key: true, alt: true, position: true },
                  orderBy: { position: "asc" },
                  take: 1
                }
              }
            }
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });
  },

  async add(userId: string, variantId: string, qty: number) {
    const cart = await this.getOrCreate(userId);

    const variant = await prismaClient.productVariant.findUnique({
      where: { id: variantId },
      include: { product: true }
    });

    if (!variant || !variant.isActive) {
      const err = new Error("VARIANT_INACTIVE_OR_NOT_FOUND");
      (err as any).status = 404;
      throw err;
    }

    if (variant.stockQty < qty) {
      const err = new Error("INSUFFICIENT_STOCK");
      (err as any).status = 400;
      throw err;
    }

    // snapshot price at add time
    const price = variant.salePrice ?? variant.mrp;

    // upsert item
    const item = await prismaClient.cartItem.upsert({
        where: {
            cartId_variantId: { cartId: cart.id, variantId }
        },
        update: { qty, price },
        create: {
            cartId: cart.id,
            variantId, qty, price
        }
    });
    return item;
  },

  async update(userId: string, variantId: string, qty: number) {
    const cart = await this.getOrCreate(userId);
    if (qty <= 0) {
      await prismaClient.cartItem.deleteMany({where: { cartId: cart.id, variantId } });
      return null;
    }

    const variant = await prismaClient.productVariant.findUnique({ where: { id: variantId } });
    if (!variant || !variant.isActive) {
      const err = new Error("VARIANT_INACTIVE_OR_NOT_FOUND");
      (err as any).status = 404;
      throw err;
    }

    if (variant.stockQty < qty) {
      const err = new Error("INSUFFICIENT_STOCK");
      (err as any).status = 400;
      throw err;
    }

    const price = variant.salePrice ?? variant.mrp;
    
    return prismaClient.cartItem.update({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
      data: { qty, price }
    });
  },

  async remove(userId: string, variantId: string) {
    const cart = await this.getOrCreate(userId);
    await prismaClient.cartItem.deleteMany({ where: { cartId: cart.id, variantId } });
    return { removed: true };
  }
};
