/*
  Warnings:

  - You are about to drop the column `meta` on the `StockLedger` table. All the data in the column will be lost.
  - Changed the type of `reason` on the `StockLedger` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "public"."StockReason" AS ENUM ('PURCHASE', 'ADJUSTMENT', 'ORDER', 'RETURN', 'CANCELLED');

-- AlterTable
ALTER TABLE "public"."StockLedger" DROP COLUMN "meta",
ADD COLUMN     "createdBy" TEXT,
ADD COLUMN     "note" TEXT,
ADD COLUMN     "refId" TEXT,
ADD COLUMN     "refType" TEXT,
DROP COLUMN "reason",
ADD COLUMN     "reason" "public"."StockReason" NOT NULL;
