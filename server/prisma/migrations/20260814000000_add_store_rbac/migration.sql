-- Mỗi tài khoản OWNER hiện tại được chuyển thành một cửa hàng độc lập.
CREATE TABLE "Store" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Store_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "User" ADD COLUMN "storeId" TEXT;

INSERT INTO "Store" ("id", "name", "updatedAt")
SELECT 'store_' || md5("id"), "storeName", CURRENT_TIMESTAMP
FROM "User";

UPDATE "User"
SET "storeId" = 'store_' || md5("id");

ALTER TABLE "User" ALTER COLUMN "storeId" SET NOT NULL;

CREATE INDEX "User_storeId_idx" ON "User"("storeId");
CREATE INDEX "User_storeId_role_idx" ON "User"("storeId", "role");

ALTER TABLE "User"
ADD CONSTRAINT "User_storeId_fkey"
FOREIGN KEY ("storeId") REFERENCES "Store"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
