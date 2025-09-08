import { Hono } from "hono";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { UserService } from "../../../services/user.service";
import { z } from "zod";
import { assertCustomer } from "../../../libs/rbac";


import {
  UpdateProfileSchema,
  AddressInput as AddressInputSchema,
  type UpdateProfileInput
} from "@repo/types/user";

// Local refinements
const Phone  = z.string().min(7).max(20);
const Postal = z.string().min(4).max(10);

// Concrete schemas used here
const UpdateProfileSchemaLocal = UpdateProfileSchema.extend({
  phone: Phone.optional()
});
const AddressCreateSchema = AddressInputSchema.extend({
  phone: Phone,
  postalCode: Postal
});
const AddressUpdateSchema = AddressInputSchema.partial().extend({
  phone: Phone.optional(),
  postalCode: Postal.optional()
});

const router = new Hono();
// GET /api/v1/user/me
router.get("/me", async (c) => {
  try {
    const u = assertCustomer(c);
    const user = await UserService.getProfile(u.id);
    if (!user) return fail("NOT_FOUND", "User not found", undefined, 404);
    return ok({
      id: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
      lastName: user.lastName,
      addresses: user.addresses,
    });
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to fetch profile", undefined, status);
  }
});

// PUT /api/v1/user/me
router.put("/me", async (c) => {
  try {
    const u = assertCustomer(c);
    const body = await c.req.json();

    const parsed = UpdateProfileSchemaLocal.safeParse(body);
    if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);

    // parsed.data now has concrete types: { firstName?: string; lastName?: string; phone?: string }
    const updated = await UserService.updateProfile(u.id, parsed.data);
    return ok({
      id: updated.id,
      firstName: updated.firstName,
      lastName: updated.lastName,
      phone: updated.phone
    });
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to update profile", undefined, status);
  }
});

// GET /api/v1/user/addresses
router.get("/addresses", async (c) => {
  try {
    const u = assertCustomer(c);
    const data = await UserService.listAddresses(u.id);
    return ok(data);
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to list addresses", undefined, status);
  }
});

// POST /api/v1/user/addresses
router.post("/addresses", async (c) => {
  try {
    const u = assertCustomer(c);
    const body = await c.req.json();

    const parsed = AddressCreateSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
    }

    const created = await UserService.createAddress(u.id, parsed.data);
    return ok(created, { status: 201 });
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to create address", undefined, status);
  }
});

// PUT /api/v1/user/addresses/:id
router.put("/addresses/:id", async (c) => {
  try {
    const u = assertCustomer(c);
    const id = c.req.param("id");
    const body = await c.req.json();

    const parsed = AddressUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
    }

    const updated = await UserService.updateAddress(u.id, id, parsed.data);
    return ok(updated);
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to update address", undefined, status);
  }
});

// DELETE /api/v1/user/addresses/:id
router.delete("/addresses/:id", async (c) => {
  try {
    const u = assertCustomer(c);
    const id = c.req.param("id");
    await UserService.deleteAddress(u.id, id);
    return ok({ deleted: true });
  } catch (e: any) {
    const status = e?.status ?? 500;
    return fail(e?.message || "UNKNOWN", "Failed to delete address", undefined, status);
  }
});

export { router as userProfileAddressRoutes };
