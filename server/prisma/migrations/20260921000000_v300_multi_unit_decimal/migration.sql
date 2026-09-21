-- FlowPOS v3.0: giữ tồn kho theo đơn vị chính và cho phép bán theo đơn vị quy đổi.
ALTER TABLE "Product"
  ALTER COLUMN "stock" TYPE DECIMAL(18,6) USING "stock"::DECIMAL(18,6),
  ALTER COLUMN "stock" SET DEFAULT 0,
  ALTER COLUMN "minStock" TYPE DECIMAL(18,6) USING "minStock"::DECIMAL(18,6),
  ALTER COLUMN "minStock" SET DEFAULT 0,
  ADD COLUMN "secondaryUnit" TEXT,
  ADD COLUMN "conversionFactor" DECIMAL(18,6);

ALTER TABLE "OrderItem"
  ALTER COLUMN "quantity" TYPE DECIMAL(18,3) USING "quantity"::DECIMAL(18,3),
  ADD COLUMN "baseQuantity" DECIMAL(18,6) NOT NULL DEFAULT 0,
  ADD COLUMN "conversionFactor" DECIMAL(18,6) NOT NULL DEFAULT 1;

UPDATE "OrderItem"
SET "baseQuantity" = "quantity"
WHERE "baseQuantity" = 0;

-- Giữ tương thích trong lúc Render chuyển từ API cũ sang API mới:
-- API cũ chưa gửi baseQuantity vẫn được tự điền bằng quantity.
CREATE OR REPLACE FUNCTION "flowpos_fill_order_item_base_quantity"()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW."baseQuantity" IS NULL OR NEW."baseQuantity" <= 0 THEN
    NEW."baseQuantity" := NEW."quantity";
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "OrderItem_fill_base_quantity"
BEFORE INSERT OR UPDATE OF "quantity", "baseQuantity" ON "OrderItem"
FOR EACH ROW
EXECUTE FUNCTION "flowpos_fill_order_item_base_quantity"();

ALTER TABLE "StockMovement"
  ALTER COLUMN "quantity" TYPE DECIMAL(18,6) USING "quantity"::DECIMAL(18,6);

ALTER TABLE "Product"
  ADD CONSTRAINT "Product_conversionFactor_check"
  CHECK (
    ("secondaryUnit" IS NULL AND "conversionFactor" IS NULL)
    OR
    ("secondaryUnit" IS NOT NULL AND "conversionFactor" IS NOT NULL AND "conversionFactor" > 0)
  );

ALTER TABLE "OrderItem"
  ADD CONSTRAINT "OrderItem_quantity_check" CHECK ("quantity" > 0),
  ADD CONSTRAINT "OrderItem_baseQuantity_check" CHECK ("baseQuantity" > 0),
  ADD CONSTRAINT "OrderItem_conversionFactor_check" CHECK ("conversionFactor" > 0);
