import { prismaClient } from "@repo/db";

export const AdminPricingService = {
  // ----- TaxClass -----
  listTaxClasses() {
    return prismaClient.taxClass.findMany({ orderBy: { createdAt: "desc" } });
  },
  createTaxClass(data: {
    name?: string | null;
    hsnCode?: string | null;
    gstRate: number;
    cessRate?: number | null;
  }) {
    return prismaClient.taxClass.create({
      data: {
        name: data.name ?? null,
        hsnCode: data.hsnCode ?? null,
        gstRate: data.gstRate as any,
        cessRate: (data.cessRate ?? null) as any
      }
    });
  },
  updateTaxClass(id: string, data: Partial<{
    name?: string | null;
    hsnCode?: string | null;
    gstRate: number;
    cessRate?: number | null;
  }>) {
    const patch: any = {};
    if ("name" in data) patch.name = data.name ?? null;
    if ("hsnCode" in data) patch.hsnCode = data.hsnCode ?? null;
    if ("gstRate" in data) patch.gstRate = data.gstRate as any;
    if ("cessRate" in data) patch.cessRate = (data.cessRate ?? null) as any;
    return prismaClient.taxClass.update({ where: { id }, data: patch });
  },
  deleteTaxClass(id: string) {
    return prismaClient.taxClass.delete({ where: { id } });
  },

  // ----- Coupon -----
  listCoupons() {
    return prismaClient.coupon.findMany({ orderBy: { createdAt: "desc" } });
  },

  async createCoupon(data: {
    code: string;
    description?: string | null;
    percentOff?: number | null;
    amountOff?: number | null;
    startsAt?: Date | null;
    endsAt?: Date | null;
    maxRedemptions?: number | null;
    isActive?: boolean;
  }) {
    // 1) Pre-check (case-insensitive) to return 409 reliably
    const dup = await prismaClient.coupon.findFirst({
        where: { code: { equals: data.code, mode: "insensitive" } },
        select: { id: true }
    });
    if (dup) {
        const err = new Error("COUPON_ALREADY_EXISTS");
        (err as any).status = 409;
        throw err;
    }
  
    try {
        return prismaClient.coupon.create({
            data: {
              code: data.code,
              description: data.description ?? null,
              percentOff: (data.percentOff ?? null) as any,
              amountOff: (data.amountOff ?? null) as any,
              startsAt: data.startsAt ?? null,
              endsAt: data.endsAt ?? null,
              maxRedemptions: data.maxRedemptions ?? null,
              isActive: data.isActive ?? true
            }
          });
    } catch (e: any) {
        // 3) Fallback: in case race inserts simultaneously
        if (e?.code === "P2002") {
            const err = new Error("COUPON_ALREADY_EXISTS");
            (err as any).status = 409;
            throw err;
        }
      throw e;
    }
  },

  updateCoupon(id: string, data: Partial<{
    code: string;
    description?: string | null;
    percentOff?: number | null;
    amountOff?: number | null;
    startsAt?: Date | null;
    endsAt?: Date | null;
    maxRedemptions?: number | null;
    isActive?: boolean;
    timesRedeemed?: number | null;
  }>) {
    const patch: any = {};
    if ("code" in data) patch.code = data.code!;
    if ("description" in data) patch.description = data.description ?? null;
    if ("percentOff" in data) patch.percentOff = (data.percentOff ?? null) as any;
    if ("amountOff" in data) patch.amountOff = (data.amountOff ?? null) as any;
    if ("startsAt" in data) patch.startsAt = data.startsAt ?? null;
    if ("endsAt" in data) patch.endsAt = data.endsAt ?? null;
    if ("maxRedemptions" in data) patch.maxRedemptions = data.maxRedemptions ?? null;
    if ("isActive" in data) patch.isActive = !!data.isActive;
    if ("timesRedeemed" in data) patch.timesRedeemed = data.timesRedeemed ?? 0;
    return prismaClient.coupon.update({ where: { id }, data: patch });
  },

  deleteCoupon(id: string) {
    return prismaClient.coupon.delete({ where: { id } });
  }
};
