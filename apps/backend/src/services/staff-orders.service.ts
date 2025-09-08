import { prismaClient } from "@repo/db";

const AllowedTransitions: Record<string, string[]> = {
  PENDING:   ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED:    ["SHIPPED"],
  SHIPPED:   ["DELIVERED"],
  DELIVERED: ["RETURN_REQUESTED"],
  RETURN_REQUESTED: ["RETURNED"]
  // CANCELLED, RETURNED are terminal
};

function canTransition(from: string, to: string) {
  return AllowedTransitions[from]?.includes(to) ?? false;
}

export const StaffOrdersService = {
  async list(params: {
    status?: string;
    q?: string;
    page: number;
    limit: number;
  }) {
    const { status, q, page, limit } = params;
    const where: any = {};
    if (status) where.status = status;
    if (q) {
      where.OR = [
        { orderNumber: { contains: q, mode: "insensitive" } },
        { user: { email: { contains: q, mode: "insensitive" } } }
      ];
    }
    const [items, total] = await Promise.all([
      prismaClient.order.findMany({
        where,
        include: {
          user: { select: { email: true } },
          payment: { select: { status: true, provider: true } },
          shipments: true
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit
      }),
      prismaClient.order.count({ where })
    ]);
    return { items, total, page, limit };
  },

  async setStatus(orderId: string, to: string) {
    const order = await prismaClient.order.findUnique({ where: { id: orderId } });
    if (!order) {
      const err = new Error("ORDER_NOT_FOUND");
      (err as any).status = 404;
      throw err;
    }
    if (order.status === to) return order;

    // business rules
    if (!canTransition(order.status, to)) {
      const err = new Error(`INVALID_TRANSITION_${order.status}_TO_${to}`);
      (err as any).status = 400;
      throw err;
    }
    // require payment before confirming/packing/shipping
    if (["CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"].includes(to) && order.paymentStatus !== "PAID") {
      const err = new Error("PAYMENT_NOT_PAID");
      (err as any).status = 400;
      throw err;
    }

    // update timestamps on certain transitions
    const data: any = { status: to };
    if (to === "DELIVERED") data.updatedAt = new Date();

    return prismaClient.order.update({ where: { id: orderId }, data });
  },

  async createShipment(orderId: string, input: {
    courier: string;
    trackingNo?: string;
    weightGrams?: number;
    cost?: number;
  }) {
    // must be PACKED → then SHIPPED
    const order = await prismaClient.order.findUnique({
      where: { id: orderId },
      include: { items: true }
    });
    if (!order) {
      const err = new Error("ORDER_NOT_FOUND");
      (err as any).status = 404;
      throw err;
    }
    if (!["CONFIRMED", "PACKED"].includes(order.status)) {
      const err = new Error("ORDER_NOT_READY_FOR_SHIPMENT");
      (err as any).status = 400;
      throw err;
    }

    const shipment = await prismaClient.shipment.create({
      data: {
        orderId,
        status: "DISPATCHED",
        courier: input.courier,
        trackingNo: input.trackingNo ?? null,
        weightGrams: input.weightGrams ?? null,
        cost: (input.cost ?? 0) as any,
        shippedAt: new Date()
      }
    });

    // set order → SHIPPED
    await prismaClient.order.update({ where: { id: orderId }, data: { status: "SHIPPED" } });

    return shipment;
  },

  async updateShipmentStatus(shipmentId: string, to: "READY" | "DISPATCHED" | "IN_TRANSIT" | "OUT_FOR_DELIVERY" | "DELIVERED" | "RETURNED") {
    const shipment = await prismaClient.shipment.findUnique({ where: { id: shipmentId } });
    if (!shipment) {
      const err = new Error("SHIPMENT_NOT_FOUND");
      (err as any).status = 404;
      throw err;
    }

    const data: any = { status: to };
    if (to === "DELIVERED") data.deliveredAt = new Date();

    const updated = await prismaClient.shipment.update({
      where: { id: shipmentId },
      data
    });

    // if delivered, mark order delivered
    if (to === "DELIVERED") {
      await prismaClient.order.update({ where: { id: shipment.orderId }, data: { status: "DELIVERED" } });
    }

    return updated;
  }
};
