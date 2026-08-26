ALTER TABLE "Order" ADD COLUMN "isDeleted" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX "Order_storeId_isDeleted_createdAt_idx"
ON "Order"("storeId", "isDeleted", "createdAt");
