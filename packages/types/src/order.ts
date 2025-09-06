import { z } from "zod"

export const CheckoutPreview = z.object({
    addressId: z.uuid(),
    shippingMethod: z.string().optional(),
    couponCode: z.string().optional()
})

export type CheckoutPreview = z.infer<typeof CheckoutPreview>;

export const PlaceOrder = CheckoutPreview.extend({
    paymentProvider: z.enum(["Razorpay", "CashOnDelivery"])
})

export type PlaceOrder = z.infer<typeof PlaceOrder>