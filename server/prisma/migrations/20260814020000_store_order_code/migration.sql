DROP INDEX IF EXISTS "Order_code_key";

CREATE UNIQUE INDEX "Order_storeId_code_key" ON "Order"("storeId", "code");
