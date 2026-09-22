-- FlowPOS v3.0 final: one unit per product, with decimal quantities.
-- IF EXISTS keeps this cleanup safe for databases that did or did not briefly deploy the earlier v3 migration.
DROP TRIGGER IF EXISTS "OrderItem_fill_base_quantity" ON "OrderItem";
DROP FUNCTION IF EXISTS "flowpos_fill_order_item_base_quantity"();

-- Normalize any orders created by the earlier v3 preview back to the product's single unit.
-- Quantity keeps six decimal places so an old conversion such as 4.5 / 4 = 1.125 is not lost.
ALTER TABLE "OrderItem"
  ALTER COLUMN "quantity" TYPE DECIMAL(18,6) USING "quantity"::DECIMAL(18,6);

UPDATE "OrderItem" AS item
SET
  "quantity" = item."baseQuantity",
  "unit" = product."unit",
  "purchasePrice" = ROUND(item."purchasePrice" * item."conversionFactor")::INTEGER,
  "price" = ROUND(item."price" * item."conversionFactor")::INTEGER
FROM "Product" AS product
WHERE product."id" = item."productId"
  AND item."baseQuantity" > 0;

ALTER TABLE "Product"
  DROP CONSTRAINT IF EXISTS "Product_conversionFactor_check",
  DROP COLUMN IF EXISTS "secondaryUnit",
  DROP COLUMN IF EXISTS "conversionFactor";

ALTER TABLE "OrderItem"
  DROP CONSTRAINT IF EXISTS "OrderItem_baseQuantity_check",
  DROP CONSTRAINT IF EXISTS "OrderItem_conversionFactor_check",
  DROP COLUMN IF EXISTS "baseQuantity",
  DROP COLUMN IF EXISTS "conversionFactor";
