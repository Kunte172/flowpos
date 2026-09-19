UPDATE "Order"
SET "status" = CASE
  WHEN "status" IN ('Đã hủy', 'Đã trả hàng') THEN 'Đã trả hàng'
  ELSE 'Đã hoàn thành'
END;

ALTER TABLE "Order"
ALTER COLUMN "status" SET DEFAULT 'Đã hoàn thành';

ALTER TABLE "Order"
ADD CONSTRAINT "Order_status_check"
CHECK ("status" IN ('Đã hoàn thành', 'Đã trả hàng'));
