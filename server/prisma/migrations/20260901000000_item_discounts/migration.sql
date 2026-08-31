-- Additive migration: preserve all existing invoices and enable per-item discounts.
ALTER TABLE "Order" ADD COLUMN "itemDiscountAmount" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "OrderItem"
  ADD COLUMN "grossSubtotal" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "discountType" "DiscountType" NOT NULL DEFAULT 'NONE',
  ADD COLUMN "discountValue" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "discountAmount" INTEGER NOT NULL DEFAULT 0;

UPDATE "OrderItem"
SET "grossSubtotal" = "subtotal"
WHERE "grossSubtotal" = 0;
