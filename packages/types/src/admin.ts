import { z } from "zod"

export const RoleUpdate = z.object({
    role: z.enum(["CUSTOMER", "STAFF", "ADMIN"])
})

export type RoleUpdate = z.infer<typeof RoleUpdate>;

export const MediaSignPut = z.object({
    key: z.string().min(3),
    contentType: z.string().min(3),
    expiresIn: z.number().int().min(30).max(3600).default(300)
});

export type  MediaSignPut = z.infer<typeof MediaSignPut>