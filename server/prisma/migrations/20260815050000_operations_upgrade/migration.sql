-- Cho phép nhiều khách hàng trùng tên; ID và số điện thoại được dùng để định danh.
DROP INDEX IF EXISTS "Customer_storeId_name_key";
CREATE INDEX IF NOT EXISTS "Customer_storeId_name_idx" ON "Customer"("storeId", "name");
UPDATE "Customer" SET "phone" = NULL WHERE BTRIM(COALESCE("phone", '')) = '';
WITH duplicate_phones AS (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "storeId", "phone" ORDER BY "updatedAt" DESC, "id") AS duplicate_rank
  FROM "Customer"
  WHERE "phone" IS NOT NULL
)
UPDATE "Customer" SET "phone" = NULL
WHERE "id" IN (SELECT "id" FROM duplicate_phones WHERE duplicate_rank > 1);
DROP INDEX IF EXISTS "Customer_storeId_phone_idx";
CREATE UNIQUE INDEX IF NOT EXISTS "Customer_storeId_phone_key" ON "Customer"("storeId", "phone");

-- Nhật ký thao tác quan trọng.
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "userId" TEXT,
    "userName" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AuditLog_storeId_createdAt_idx" ON "AuditLog"("storeId", "createdAt");
CREATE INDEX "AuditLog_userId_createdAt_idx" ON "AuditLog"("userId", "createdAt");
CREATE INDEX "AuditLog_storeId_action_idx" ON "AuditLog"("storeId", "action");

ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_storeId_fkey"
FOREIGN KEY ("storeId") REFERENCES "Store"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
