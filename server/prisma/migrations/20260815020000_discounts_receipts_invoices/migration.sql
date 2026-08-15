CREATE TYPE "DiscountType" AS ENUM ('NONE', 'PERCENT', 'AMOUNT');

ALTER TABLE "Order"
ADD COLUMN "subtotal" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "discountType" "DiscountType" NOT NULL DEFAULT 'NONE',
ADD COLUMN "discountValue" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "discountAmount" INTEGER NOT NULL DEFAULT 0;

UPDATE "Order" SET "subtotal" = "total" WHERE "subtotal" = 0;
