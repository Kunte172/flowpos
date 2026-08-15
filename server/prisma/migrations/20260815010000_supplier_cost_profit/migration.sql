ALTER TABLE "Product"
ADD COLUMN "supplierName" TEXT NOT NULL DEFAULT 'Chưa cập nhật',
ADD COLUMN "supplierPhone" TEXT,
ADD COLUMN "purchasePrice" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "OrderItem"
ADD COLUMN "purchasePrice" INTEGER NOT NULL DEFAULT 0;

CREATE TYPE "StockMovementType" AS ENUM ('IN', 'OUT');

CREATE TABLE "StockMovement" (
  "id" TEXT NOT NULL,
  "storeId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "type" "StockMovementType" NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unitPrice" INTEGER NOT NULL DEFAULT 0,
  "supplierName" TEXT,
  "supplierPhone" TEXT,
  "note" TEXT,
  "createdById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StockMovement_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "StockMovement_storeId_createdAt_idx" ON "StockMovement"("storeId", "createdAt");
CREATE INDEX "StockMovement_productId_createdAt_idx" ON "StockMovement"("productId", "createdAt");
CREATE INDEX "StockMovement_createdById_idx" ON "StockMovement"("createdById");
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
