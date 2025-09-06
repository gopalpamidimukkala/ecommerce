import { z } from "zod";

export const UpdateProfileSchema = z.object({
  firstName: z.string().optional(),
  lastName:  z.string().optional(),
  phone:     z.string().optional()
});
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;

export const AddressInput = z.object({
  name: z.string(),
  phone: z.string(),
  line1: z.string(),
  line2: z.string().optional(),
  city: z.string(),
  state: z.string(),
  postalCode: z.string(),
  country: z.string().default("IN"),
  isDefault: z.boolean().default(false),
  type: z.enum(["BILLING", "SHIPPING"])
});
export type AddressInput = z.infer<typeof AddressInput>;
