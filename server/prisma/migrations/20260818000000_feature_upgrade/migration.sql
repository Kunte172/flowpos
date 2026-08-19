-- Soft-delete khách hàng để hỗ trợ hoàn tác mà vẫn giữ nguyên hóa đơn lịch sử.
ALTER TABLE "Customer" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;
CREATE INDEX "Customer_storeId_isActive_idx" ON "Customer"("storeId", "isActive");

-- Dữ liệu bản nháp/tích hợp hóa đơn điện tử. Không tự xem là hóa đơn thuế đã phát hành.
ALTER TABLE "Order"
ADD COLUMN "eInvoiceStatus" TEXT NOT NULL DEFAULT 'NONE',
ADD COLUMN "eInvoiceBuyerName" TEXT,
ADD COLUMN "eInvoiceBuyerTaxCode" TEXT,
ADD COLUMN "eInvoiceBuyerAddress" TEXT,
ADD COLUMN "eInvoiceBuyerEmail" TEXT,
ADD COLUMN "eInvoiceProvider" TEXT,
ADD COLUMN "eInvoiceReference" TEXT,
ADD COLUMN "eInvoiceLookupCode" TEXT,
ADD COLUMN "eInvoiceIssuedAt" TIMESTAMP(3);

CREATE INDEX "Order_storeId_eInvoiceStatus_idx" ON "Order"("storeId", "eInvoiceStatus");
