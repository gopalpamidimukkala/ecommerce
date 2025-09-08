import { prismaClient } from "@repo/db";

export const ShipmentService = {
  async create(orderId: string, data: {
    courier: string;
    trackingNo?: string | null;
    weightGrams?: number | null;
    cost?: number | null;
  }) {
    return prismaClient.shipment.create({
      data: {
        orderId,
        courier: data.courier,
        trackingNo: data.trackingNo ?? null,
        weightGrams: data.weightGrams ?? null,
        cost: (data.cost ?? 0) as any,
        status: "READY"
      }
    });
  },

  async update(id: string, data: Partial<{
    courier: string;
    trackingNo?: string | null;
    weightGrams?: number | null;
    cost?: number | null;
    status: "READY" | "DISPATCHED" | "IN_TRANSIT" | "OUT_FOR_DELIVERY" | "DELIVERED" | "RETURNED";
  }>) {
    const updated = await prismaClient.shipment.update({
      where: { id },
      data: {
        ...data,
        cost: data.cost !== undefined ? (data.cost as any) : undefined
      }
    });

    // propagate order status based on shipment status
    if (data.status) {
      let orderStatus: any = null;
      switch (data.status) {
        case "DISPATCHED":
        case "IN_TRANSIT":
        case "OUT_FOR_DELIVERY":
          orderStatus = "SHIPPED"; break;
        case "DELIVERED":
          orderStatus = "DELIVERED"; break;
        case "RETURNED":
          orderStatus = "RETURNED"; break;
      }
      if (orderStatus) {
        await prismaClient.order.update({
          where: { id: updated.orderId },
          data: { status: orderStatus }
        });
      }
    }

    return updated;
  },

  list(orderId: string) {
    return prismaClient.shipment.findMany({
      where: { orderId },
      orderBy: { createdAt: "desc" }
    });
  }

};
