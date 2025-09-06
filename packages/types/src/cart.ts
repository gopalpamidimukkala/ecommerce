import { z } from "zod"

export const CartAdd = z.object({
    variantId: z.uuid(),
    qty: z.number().int().min(1).max(50).default(1)
})

export type CartAdd = z.infer<typeof CartAdd>;

export const CartUpdate = z.object({
    qty: z.number().int().min(0).max(50)
})

export type CartUpdate = z.infer<typeof CartUpdate> 