-- Lưu đơn vị tính tại thời điểm bán để hóa đơn A5 luôn đúng với lịch sử.
ALTER TABLE "OrderItem" ADD COLUMN "unit" TEXT NOT NULL DEFAULT '';

-- Bổ sung đơn vị tính cho các hóa đơn cũ từ sản phẩm hiện tại khi còn dữ liệu.
UPDATE "OrderItem" AS item
SET "unit" = product."unit"
FROM "Product" AS product
WHERE item."productId" = product."id" AND item."unit" = '';
