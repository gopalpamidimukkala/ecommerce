import { prismaClient } from "@repo/db";
import { CheckoutService as PreviewService } from "./checkout.service"; // reuse preview if you want
import { InventoryService } from "./inventory.service";

export const CheckoutService = {
  async preview(userId: string, opts: { couponCode?: string }) {
    const cart = await prismaClient.cart.findFirst({
      where: { userId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: { include: { taxClass: true } },
                taxClass: true
              }
            }
          }
        }
      }
    });

    if (!cart || cart.items.length === 0) {
      const err = new Error("CART_EMPTY");
      (err as any).status = 400;
      throw err;
    }

    let subTotal = 0;
    let taxTotal = 0;

    for (const item of cart.items) {
      const lineSub = Number(item.qty) * Number(item.price);
      subTotal += lineSub;

      const taxClass = item.variant.taxClass ?? item.variant.product.taxClass;
      if (taxClass) {
        const gst = Number(taxClass.gstRate || 0);
        const cess = Number(taxClass.cessRate || 0);
        const lineTax = lineSub * ((gst + cess) / 100);
        taxTotal += lineTax;
      }
    }

    // simple shipping rule (flat 100 INR if subtotal < 1000)
    const shippingTotal = subTotal >= 1000 ? 0 : 100;

    // apply coupon if provided
    let discountTotal = 0;
    if (opts.couponCode) {
      const coupon = await prismaClient.coupon.findFirst({
        where: { code: opts.couponCode, isActive: true }
      });
      if (!coupon) {
        const err = new Error("INVALID_COUPON");
        (err as any).status = 400;
        throw err;
      }
      if (coupon.percentOff) {
        discountTotal = (subTotal * Number(coupon.percentOff)) / 100;
      } else if (coupon.amountOff) {
        discountTotal = Number(coupon.amountOff);
      }
    }

    const grandTotal = subTotal + taxTotal + shippingTotal - discountTotal;

    return {
      subTotal,
      taxTotal,
      shippingTotal,
      discountTotal,
      grandTotal
    };
  },

  async place(userId: string, input: {
    billingAddressId: string;
    shippingAddressId: string;
    couponCode?: string;
    paymentMethod: "DUMMY" | "COD" | "RAZORPAY";
  }) {
    return await prismaClient.$transaction(async (tx) => {
      // Load cart (with items)
      const cart = await tx.cart.findFirst({
        where: { userId },
        include: {
          items: true, // keep lean; we'll re-fetch fresh variants below
        }
      });
      if (!cart || cart.items.length === 0) {
        const err = new Error("CART_EMPTY");
        (err as any).status = 400;
        throw err;
      }
  
      // --- REVALIDATE against current DB state (fresh reads) ---
      for (const item of cart.items) {
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          include: { product: { include: { taxClass: true } }, taxClass: true }
        });
  
        if (!variant || !variant.isActive) {
          const err: any = new Error("VARIANT_INACTIVE");
          err.status = 409;
          throw err;
        }
        if (variant.stockQty < item.qty) {
          const err: any = new Error("OUT_OF_STOCK");
          err.status = 409;
          throw err;
        }
  
        const currentPrice = Number(variant.salePrice ?? variant.mrp);
        if (Number(item.price) !== currentPrice) {
          const err: any = new Error("PRICE_CHANGED");
          err.status = 409;
          throw err;
        }
      }
  
      // --- calculate totals using cart snapshot prices (validated above) ---
      let subTotal = 0;
      let taxTotal = 0;
      const orderItemsData: any[] = [];
  
      for (const item of cart.items) {
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          include: { product: { include: { taxClass: true } }, taxClass: true }
        });
        // variant guaranteed by revalidation loop
        const unitPrice = Number(item.price);
        const lineSubTotal = unitPrice * item.qty;
  
        const taxClass = variant!.taxClass ?? variant!.product.taxClass;
        const gst = Number(taxClass?.gstRate ?? 0);
        const cess = Number(taxClass?.cessRate ?? 0);
        const lineTax = lineSubTotal * ((gst + cess) / 100);
        const lineTotal = lineSubTotal + lineTax;
  
        subTotal += lineSubTotal;
        taxTotal += lineTax;
  
        orderItemsData.push({
          productId: variant!.productId,
          variantId: variant!.id,
          title: variant!.product.title,
          sku: variant!.sku,
          hsnCode: taxClass?.hsnCode ?? null,
          gstRate: (taxClass?.gstRate ?? null) as any,
          unitPrice: unitPrice as any,
          quantity: item.qty,
          lineSubTotal: lineSubTotal as any,
          taxAmount: lineTax as any,
          lineTotal: lineTotal as any
        });
      }
  
      const shippingTotal = subTotal >= 1000 ? 0 : 100;
  
      // --- coupon (including optional validity window checks) ---
      let discountTotal = 0;
      let couponRecord: any = null;
      if (input.couponCode) {
        couponRecord = await tx.coupon.findFirst({
          where: { code: input.couponCode, isActive: true }
        });
        if (!couponRecord) {
          const err = new Error("INVALID_COUPON");
          (err as any).status = 400;
          throw err;
        }
        const now = new Date();
        if (couponRecord.startsAt && now < couponRecord.startsAt) {
          const err = new Error("COUPON_NOT_STARTED");
          (err as any).status = 400;
          throw err;
        }
        if (couponRecord.endsAt && now > couponRecord.endsAt) {
          const err = new Error("COUPON_EXPIRED");
          (err as any).status = 400;
          throw err;
        }
        if (couponRecord.percentOff) {
          discountTotal = (subTotal * Number(couponRecord.percentOff)) / 100;
        } else if (couponRecord.amountOff) {
          discountTotal = Number(couponRecord.amountOff);
        }
      }
  
      const grandTotal = subTotal + taxTotal + shippingTotal - discountTotal;
  
      // --- create order (initial status depends on payment method) ---
      // PENDING for RAZORPAY (await webhook), CONFIRMED for DUMMY/COD
      const initialOrderStatus =
        input.paymentMethod === "RAZORPAY" ? "PENDING" : "CONFIRMED";
      const initialPaymentStatus =
        input.paymentMethod === "DUMMY" ? "PAID" :
        input.paymentMethod === "COD" ? "PENDING" :
        "PENDING";
  
      const order = await tx.order.create({
        data: {
          orderNumber: `ORD-${Date.now()}`,
          userId,
          status: initialOrderStatus,
          paymentStatus: initialPaymentStatus,
          currency: "INR",
          subTotal: subTotal as any,
          taxTotal: taxTotal as any,
          shippingTotal: shippingTotal as any,
          discountTotal: discountTotal as any,
          grandTotal: grandTotal as any,
          billingAddressId: input.billingAddressId,
          shippingAddressId: input.shippingAddressId
        }
      });
  
      // --- add items snapshot ---
      for (const oi of orderItemsData) {
        await tx.orderItem.create({ data: { ...oi, orderId: order.id } });
      }
  
      // --- link coupon & increment redemption ---
      if (couponRecord) {
        await tx.orderCoupon.create({
          data: { orderId: order.id, couponId: couponRecord.id, amount: discountTotal as any }
        });
        await tx.coupon.update({
          where: { id: couponRecord.id },
          data: { timesRedeemed: (couponRecord.timesRedeemed ?? 0) + 1 }
        });
      }
  
      // --- payment record ---
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          provider: input.paymentMethod,              // "DUMMY" | "COD" | "RAZORPAY"
          status: initialPaymentStatus,               // PAID for DUMMY; PENDING otherwise
          amount: grandTotal as any,
          currency: "INR",
          method: input.paymentMethod
        }
      });
  
      // --- stock handling:
      // DUMMY: capture now → decrement stock now
      // COD:   reserve now   → decrement stock now (payment pending)
      // RAZORPAY: wait for webhook → don't touch stock here
      if (input.paymentMethod === "DUMMY" || input.paymentMethod === "COD") {
        for (const item of cart.items) {
          await InventoryService.adjust({
            variantId: item.variantId,
            delta: -item.qty,
            reason: "ORDER",
            refType: "ORDER",
            refId: order.id,
            note: input.paymentMethod === "DUMMY" ? "Dummy payment capture" : "COD reservation",
            actorUserId: userId
          });
        }
  
        // For DUMMY we already set PAID + CONFIRMED above.
        // For COD we keep paymentStatus=PENDING and status=CONFIRMED (packed/ship later).
      }
  
      // --- clear cart ---
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
  
      return { order, payment };
    });
  }
  
};
