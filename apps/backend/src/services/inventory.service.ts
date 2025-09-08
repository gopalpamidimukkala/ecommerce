import { prismaClient } from "@repo/db";

function calcStatus(qty: number, low: number) {
  if (qty <= 0) return "OUT_OF_STOCK";
  if (qty <= (low || 3)) return "LOW_STOCK";
  return "IN_STOCK";
}

export const InventoryService = {
  async adjust(opts: {
    variantId: string;
    delta: number;                     // +in / -out
    reason: "PURCHASE" | "ADJUSTMENT" | "ORDER" | "RETURN" | "CANCELLED";
    refType?: string;
    refId?: string;
    note?: string;
    actorUserId?: string | null;
  }) {
    
    return await prismaClient.$transaction(async (tx) => {
      const v = await tx.productVariant.findUnique({ where: { id: opts.variantId } });
      if (!v) {
        const err = new Error("VARIANT_NOT_FOUND");
        (err as any).status = 404;
        throw err;
      }

      const newQty = v.stockQty + opts.delta;
      if (newQty < 0) {
        const err = new Error("INSUFFICIENT_STOCK");
        (err as any).status = 400;
        throw err;
      }

      const status = calcStatus(newQty, v.lowStockLevel);

      const updated = await tx.productVariant.update({
        where: { id: v.id },
        data: { stockQty: newQty, status }
      });

      await tx.stockLedger.create({
        data: {
          variantId: v.id,
          delta: opts.delta,
          reason: opts.reason as any,
          refType: opts.refType ?? null,
          refId: opts.refId ?? null,
          note: opts.note ?? null,
          createdBy: opts.actorUserId ?? null
        }
      });

      return updated;
    });
  },

  listLedger(variantId: string, page = 1, limit = 20) {
    return prismaClient.stockLedger.findMany({
      where: { variantId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit
    });
  }

};
