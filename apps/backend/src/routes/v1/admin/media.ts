import { Hono } from "hono";
import { z } from "zod";
import { ok, fail } from "../../../libs/responses";
import { getAuthUser } from "../../../libs/auth-user";
import { deleteObject, signPutUrl } from "@repo/utils/r2";
import { prismaClient } from "@repo/db";

const router = new Hono();


const SignSchema = z.object({
  keyPrefix: z.string().min(1), // e.g. "products/ax77"
  contentType: z.string().min(1),
  ext: z.string().optional() // e.g. "jpg"
});

// POST /api/v1/admin/media/sign-put
router.post("/media/sign-put", async (c) => {
  try {
    const u = getAuthUser(c);
    if (u.role !== "ADMIN" && u.role !== "STAFF") {
      return fail("FORBIDDEN", "Not authorized", undefined, 403);
    }

    const body = await c.req.json();
    const parsed = SignSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
    }

    const { keyPrefix, contentType, ext } = parsed.data;
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext ? "." + ext : ""}`;
    const key = `${keyPrefix}/${filename}`;

    const { url } = await signPutUrl({ key, contentType });

    return ok({ url, r2Key: key, headers: { "Content-Type": contentType } });
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to sign put", undefined, 500);
  }
});

// attach image to product
const ImageSchema = z.object({
  r2Key: z.string(),
  alt: z.string().optional(),
  position: z.number().optional()
});

router.post("/products/:id/images", async (c) => {
  try {
    const u = getAuthUser(c);
    if (u.role !== "ADMIN" && u.role !== "STAFF") {
      return fail("FORBIDDEN", "Not authorized", undefined, 403);
    }

    const id = c.req.param("id");
    const body = await c.req.json();
    const parsed = ImageSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid input", parsed.error.issues, 400);
    }

    const img = await prismaClient.productImage.create({
      data: {
        productId: id,
        r2Key: parsed.data.r2Key,
        alt: parsed.data.alt ?? null,
        position: parsed.data.position ?? 0
      }
    });

    return ok(img, { status: 201 });
  } catch (e: any) {
    return fail(e?.message || "UNKNOWN", "Failed to attach image", undefined, 500);
  }
});

// delete image
router.delete("/images/:id", async (c) => {
    try {
      const u = getAuthUser(c);
      if (u.role !== "ADMIN" && u.role !== "STAFF") return fail("FORBIDDEN", "Not authorized", undefined, 403);
  
      const id = c.req.param("id");
      // fetch key first
      const img = await prismaClient.productImage.findUnique({ where: { id }, select: { r2Key: true } });
      if (!img) return ok({ deleted: false }); // idempotent
  
      await prismaClient.$transaction(async (tx) => {
        await tx.productImage.delete({ where: { id } });
        // best-effort delete in R2 (don’t block DB delete on R2 error)
        try { await deleteObject(img.r2Key); } catch {}
      });
  
      return ok({ deleted: true });
    } catch (e: any) {
      return fail(e?.message || "UNKNOWN", "Failed to delete image", undefined, e?.status ?? 500);
    }
});
  

export { router as adminMediaRoutes };
