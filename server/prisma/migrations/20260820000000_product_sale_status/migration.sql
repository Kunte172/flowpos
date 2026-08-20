-- Trạng thái kinh doanh độc lập với xóa mềm: sản phẩm vẫn được quản lý trong kho
-- nhưng không xuất hiện và không thể thanh toán tại quầy.
ALTER TABLE "Product" ADD COLUMN "isForSale" BOOLEAN NOT NULL DEFAULT true;
CREATE INDEX "Product_storeId_isActive_isForSale_idx" ON "Product"("storeId", "isActive", "isForSale");
