// /* prisma/seed.ts */
// import { PrismaClient } from "../generated/prisma";
// import { Decimal } from '@prisma/client/runtime/library';

// const prisma = new PrismaClient();

// async function main() {
//   // 1) Sports
//   const badminton = await prisma.sport.upsert({
//     where: { slug: 'badminton' },
//     update: {},
//     create: { slug: 'badminton', name: 'Badminton' }
//   });

//   const cricket = await prisma.sport.upsert({
//     where: { slug: 'cricket' },
//     update: {},
//     create: { slug: 'cricket', name: 'Cricket' }
//   });

//   // 2) Categories & Subcategories
//   const shoes = await prisma.category.upsert({
//     where: { slug: 'shoes' },
//     update: {},
//     create: {
//       slug: 'shoes',
//       name: 'Shoes',
//       sportId: cricket.id, // example: cricket shoes
//     }
//   });

//   const studs = await prisma.subcategory.upsert({
//     where: { slug: 'studs' },
//     update: {},
//     create: {
//       slug: 'studs',
//       name: 'Studs',
//       categoryId: shoes.id
//     }
//   });

//   const rackets = await prisma.category.upsert({
//     where: { slug: 'rackets' },
//     update: {},
//     create: {
//       slug: 'rackets',
//       name: 'Rackets',
//       sportId: badminton.id
//     }
//   });

//   const headHeavy = await prisma.subcategory.upsert({
//     where: { slug: 'head-heavy' },
//     update: {},
//     create: {
//       slug: 'head-heavy',
//       name: 'Head-Heavy',
//       categoryId: rackets.id
//     }
//   });

//   // 3) Brands
//   const yonex = await prisma.brand.upsert({
//     where: { slug: 'yonex' },
//     update: {},
//     create: { slug: 'yonex', name: 'Yonex', logoUrl: null }
//   });

//   const dsc = await prisma.brand.upsert({
//     where: { slug: 'dsc' },
//     update: {},
//     create: { slug: 'dsc', name: 'DSC', logoUrl: null }
//   });

//   // 4) Tax classes (India examples)
//   const tax12 = await prisma.taxClass.upsert({
//     where: { id: 'tax-12' }, // synthetic key for upsert
//     update: {},
//     create: {
//       id: 'tax-12',
//       name: 'HSN 9506 - 12%',
//       hsnCode: '9506',
//       gstRate: new Decimal(12.0),
//     }
//   });

//   const tax18 = await prisma.taxClass.upsert({
//     where: { id: 'tax-18' },
//     update: {},
//     create: {
//       id: 'tax-18',
//       name: 'HSN 9506 - 18%',
//       hsnCode: '9506',
//       gstRate: new Decimal(12.0),
//     }
//   });

//   // 5) Product with Variants & Images
//   const product = await prisma.product.upsert({
//     where: { slug: 'yonex-astrox-77' },
//     update: {},
//     create: {
//       title: 'Yonex Astrox 77',
//       slug: 'yonex-astrox-77',
//       brandId: yonex.id,
//       sportId: badminton.id,
//       categoryId: rackets.id,
//       subcategoryId: headHeavy.id,
//       description: 'Head-heavy badminton racket suitable for power smashes.',
//       highlights: ['Head-heavy', 'Isometric', 'Graphite frame'],
//       isActive: true,
//       tags: ['badminton', 'racket', 'head-heavy'],
//       seoTitle: 'Yonex Astrox 77 Racket',
//       seoDescription: 'Powerful head-heavy racket for intermediate to advanced players.',
//       taxClassId: tax12.id,
//       specs: {
//         balance: 'Head-Heavy',
//         weightClass: '4U',
//         grip: 'G5',
//         tension: '20-28 lbs'
//       },
//     }
//   });

//   const v1 = await prisma.productVariant.upsert({
//     where: { sku: 'AX77-4U-G5-BLACK' },
//     update: {},
//     create: {
//       productId: product.id,
//       sku: 'AX77-4U-G5-BLACK',
//       size: null,
//       color: 'Black',
//       otherOption: '4U/G5',
//       currency: 'INR',
//       mrp: new Decimal(14999),
//       salePrice: new Decimal(12999),
//       taxClassId: tax12.id,
//       stockQty: 10,
//       lowStockLevel: 3,
//       status: 'IN_STOCK',
//       weightGrams: 83,
//       isActive: true,
//     }
//   });

//   const v2 = await prisma.productVariant.upsert({
//     where: { sku: 'AX77-4U-G5-BLUE' },
//     update: {},
//     create: {
//       productId: product.id,
//       sku: 'AX77-4U-G5-BLUE',
//       color: 'Blue',
//       otherOption: '4U/G5',
//       currency: 'INR',
//       mrp: new Decimal(14999),
//       salePrice: new Decimal(12999),
//       taxClassId: tax12.id,
//       stockQty: 4,
//       lowStockLevel: 3,
//       status: 'LOW_STOCK',
//       weightGrams: 83,
//       isActive: true,
//     }
//   });

//   // 6) Images (R2 object keys only)
//   await prisma.productImage.createMany({
//     data: [
//       {
//         productId: product.id,
//         variantId: v1.id,
//         r2Key: 'products/yonex/astrox-77/black/front.jpg',
//         alt: 'Yonex Astrox 77 Black - Front',
//         position: 0
//       },
//       {
//         productId: product.id,
//         variantId: v1.id,
//         r2Key: 'products/yonex/astrox-77/black/side.jpg',
//         alt: 'Yonex Astrox 77 Black - Side',
//         position: 1
//       },
//       {
//         productId: product.id,
//         variantId: v2.id,
//         r2Key: 'products/yonex/astrox-77/blue/front.jpg',
//         alt: 'Yonex Astrox 77 Blue - Front',
//         position: 0
//       }
//     ]
//   });

//   console.log('Seed complete ✅');
// }

// main()
//   .catch((e) => {
//     console.error(e);
//     process.exit(1);
//   })
//   .finally(async () => {
//     await prisma.$disconnect();
//   });
// quick seed script in packages/db/prisma/seed.ts

// If your Prisma client is the default (@prisma/client), use this:
import { PrismaClient, UserRole } from "../generated/prisma";

// If you configured a custom generator output under packages/db/generated/prisma,
// then instead use:
// import { PrismaClient, UserRole } from "../generated/prisma";

const prisma = new PrismaClient();

async function main() {
  console.log("[seed] DATABASE_URL =", process.env.DATABASE_URL);

  // Create or reuse a dev user. This makes testing headers + DB work.
  const user = await prisma.user.upsert({
    where: { clerkUserId: "dev_clerk_123" },
    update: {},
    create: {
      clerkUserId: "dev_clerk_123",
      email: "dev@example.com",
      role: UserRole.CUSTOMER
    }
  });

  console.log("[seed] user id =", user.id);
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log("[seed] done.");
  })
  .catch(async (e) => {
    console.error("[seed] error:", e);
    await prisma.$disconnect();
    process.exit(1);
  });
