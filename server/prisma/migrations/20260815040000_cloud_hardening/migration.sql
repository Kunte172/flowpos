-- Chống gửi lặp đơn hàng khi kết nối mạng bị gián đoạn.
ALTER TABLE "Order" ADD COLUMN "requestKey" TEXT;
CREATE UNIQUE INDEX "Order_storeId_requestKey_key" ON "Order"("storeId", "requestKey");

-- Ghi nhận một lần nhập kho để có thể trả lại kết quả cũ khi frontend gửi lại.
CREATE TABLE "StockReceipt" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "requestKey" TEXT NOT NULL,
    "note" TEXT,
    "totalItems" INTEGER NOT NULL,
    "createdProducts" INTEGER NOT NULL DEFAULT 0,
    "updatedProducts" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StockReceipt_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "StockReceipt_storeId_requestKey_key" ON "StockReceipt"("storeId", "requestKey");
CREATE INDEX "StockReceipt_storeId_createdAt_idx" ON "StockReceipt"("storeId", "createdAt");
CREATE INDEX "StockReceipt_createdById_idx" ON "StockReceipt"("createdById");

ALTER TABLE "StockReceipt" ADD CONSTRAINT "StockReceipt_storeId_fkey"
FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StockReceipt" ADD CONSTRAINT "StockReceipt_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Phần chi nhánh đã được bỏ khỏi sản phẩm nên dọn hoàn toàn cấu trúc cũ.
ALTER TABLE "Order" DROP CONSTRAINT IF EXISTS "Order_branchId_fkey";
DROP INDEX IF EXISTS "Order_branchId_idx";
ALTER TABLE "Order" DROP COLUMN IF EXISTS "branchId";
DROP TABLE IF EXISTS "Branch";
