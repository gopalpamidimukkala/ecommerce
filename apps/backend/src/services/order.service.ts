import { prismaClient } from "@repo/db";

export const OrderService = {
  async list(userId: string) {
    return prismaClient.order.findMany({
      where: { userId },
      include: {
        items: {
          include: {
            product: { select: { id: true, title: true, slug: true } },
            variant: { select: { id: true, sku: true } }
          }
        },
        payment: true,
        shipments: true
      },
      orderBy: { createdAt: "desc" }
    });
  },

  async get(userId: string, orderId: string) {
    return prismaClient.order.findFirst({
      where: { id: orderId, userId },
      include: {
        items: {
          include: {
            product: { select: { id: true, title: true, slug: true } },
            variant: { select: { id: true, sku: true } }
          }
        },
        payment: true,
        shipments: true,
        billingAddress: true,
        shippingAddress: true
      }
    });
  }
};
