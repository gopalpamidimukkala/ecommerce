// apps/backend/scripts/cleanup-carts.ts
import { prismaClient } from "@repo/db";

async function main() {
  const days = Number(process.env.CART_TTL_DAYS || 30);
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const staleCarts = await prismaClient.cart.findMany({
    where: { updatedAt: { lt: cutoff } },
    select: { id: true }
  });

  if (staleCarts.length === 0) {
    console.log(`[cleanup-carts] nothing to delete (older than ${days}d)`);
    return;
  }

  const ids = staleCarts.map(c => c.id);
  await prismaClient.$transaction([
    prismaClient.cartItem.deleteMany({ where: { cartId: { in: ids } } }),
    prismaClient.cart.deleteMany({ where: { id: { in: ids } } })
  ]);

  console.log(`[cleanup-carts] deleted ${ids.length} carts older than ${days}d`);
}

main().then(() => process.exit(0)).catch((e) => {
  console.error(e);
  process.exit(1);
});
