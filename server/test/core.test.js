import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

process.env.DATABASE_URL ||= "postgresql://test:test@127.0.0.1:9/test";
process.env.DIRECT_URL ||= process.env.DATABASE_URL;
process.env.JWT_ACCESS_SECRET ||= "test-secret-with-at-least-thirty-two-characters";

const { calculateProductPricing } = await import("../src/utils/pricing.js");
const { calculateAdjustedOrderLine, calculateDiscount, calculateOrderTotals } = await import("../src/utils/discounts.js");
const { PERMISSIONS, roleHasPermission } = await import("../src/config/rbac.js");
const { publicOrder } = await import("../src/utils/order.js");
const { LATEST_MIGRATION } = await import("../src/config/database.js");
const { buildInventorySuggestions, findSupplier } = await import("../../src/utils/inventorySuggestions.js");
const { vietnameseMoneyWords } = await import("../../src/utils/vietnameseNumber.js");
const { matchesSearchTokens, normalizeSearch, normalizeProductCode, searchRelevance } = await import("../../src/utils/search.js");
const { fillMissingProductSkus, nextProductSku } = await import("../src/utils/product-sku.js");
const { buildProfitReport } = await import("../src/routes/reports.routes.js");
const { buildInventoryVelocity } = await import("../src/utils/inventory-velocity.js");
const { resolveSaleUnit } = await import("../src/utils/units.js");
const { createCartLine, switchCartLineUnit } = await import("../../src/utils/units.js");

test("tự cấp mã SP và giữ nguyên mã sản phẩm người dùng nhập", async () => {
  assert.equal(nextProductSku([]), "SP000001");
  assert.equal(nextProductSku(["SP000001", "SP000009", "PVC-021"]), "SP000010");

  const tx = {
    $executeRaw: async () => 1,
    product: { findMany: async () => [{ sku: "SP000001" }, { sku: "SP000002" }] },
  };
  const products = await fillMissingProductSkus(tx, "store-1", [
    { sku: "", name: "Ống 21" },
    { sku: "ong-tu-chon", name: "Ống 27" },
    { name: "Ống 34" },
  ]);
  assert.deepEqual(products.map((product) => product.sku), ["SP000003", "ONG-TU-CHON", "SP000004"]);
});

test("tính giá nhập và giá bán từ giá niêm yết", () => {
  assert.deepEqual(calculateProductPricing({
    listPrice: 50_000,
    purchaseDiscountPercent: 40,
    saleDiscountPercent: 16,
  }), {
    listPrice: 50_000,
    purchaseDiscountPercent: 40,
    purchasePrice: 30_000,
    saleDiscountPercent: 16,
    price: 42_000,
  });
  assert.deepEqual(calculateProductPricing({
    listPrice: 50_000,
    purchaseDiscountPercent: 40,
    saleDiscountPercent: null,
    price: 45_000,
  }), {
    listPrice: 50_000,
    purchaseDiscountPercent: 40,
    purchasePrice: 30_000,
    saleDiscountPercent: 0,
    price: 45_000,
  });
});

test("tính chiết khấu đơn theo phần trăm và số tiền", () => {
  assert.deepEqual(calculateDiscount(100_000, "PERCENT", 10), { discountAmount: 10_000, total: 90_000 });
  assert.deepEqual(calculateDiscount(100_000, "AMOUNT", 150_000), { discountAmount: 100_000, total: 0 });
  assert.throws(() => calculateDiscount(100_000, "PERCENT", 101));
});

test("tính đồng thời chiết khấu từng mặt hàng và toàn hóa đơn", () => {
  const result = calculateOrderTotals([
    { grossSubtotal: 200_000, discountAmount: 20_000, subtotal: 180_000 },
    { grossSubtotal: 50_000, discountAmount: 5_000, subtotal: 45_000 },
  ], "PERCENT", 10);
  assert.equal(result.grossSubtotal, 250_000);
  assert.equal(result.itemDiscountAmount, 25_000);
  assert.equal(result.subtotal, 225_000);
  assert.equal(result.orderDiscountAmount, 22_500);
  assert.equal(result.total, 202_500);
});

test("tìm sản phẩm tiếng Việt không dấu theo nhiều từ không liền nhau", () => {
  assert.equal(normalizeSearch("Ống nước Đệ Nhất"), "ong nuoc de nhat");
  assert.equal(matchesSearchTokens("Ống 90 C1", "ong c1"), true);
  assert.equal(matchesSearchTokens("Ống 90 C1", "ống c1"), true);
  assert.equal(matchesSearchTokens("Ống nhựa 90 C1", "c1 ong"), true);
  assert.equal(matchesSearchTokens("Ống 90 C2", "ong c1"), false);
  assert.equal(matchesSearchTokens("Ong mật", "ống"), false);
  assert.equal(matchesSearchTokens("Bánh xe không phanh", "ong"), false);
  assert.equal(matchesSearchTokens("Bánh xe đen", "bxd"), true);
  assert.equal(matchesSearchTokens("SP000125 Ống 21 C1", "125 ong"), true);
  assert.equal(matchesSearchTokens("SP000125 Ống 21 C1", "sp125"), true);
  assert.equal(matchesSearchTokens("Ống 21 C1", "ong 1"), true);
  assert.equal(matchesSearchTokens("Ống 21 C2", "ong 1"), false);
  assert.equal(normalizeProductCode("SP-000125"), "sp125");
  assert.ok(searchRelevance({ primary: "Ống 90 C1", code: "SP000125" }, "ống 90 c1")
    > searchRelevance({ primary: "Ống nhựa 90 C1", code: "SP000126" }, "ống 90 c1"));
  assert.ok(searchRelevance({ primary: "Ống nhựa 90 C1" }, "ống 90 c1")
    > searchRelevance({ primary: "Van cho ống 90 C1" }, "ống 90 c1"));
});

test("điều chỉnh giá từng dòng tự nhận diện tăng giảm và chỉ ghi chiết khấu khi giảm", () => {
  const product = { price: 20_000, listPrice: 25_000 };
  assert.deepEqual(calculateAdjustedOrderLine(product, {
    quantity: 2, unitPrice: 18_000, priceReference: "SALE_PRICE", discountType: "AMOUNT", discountValue: 4_000,
  }), {
    price: 20_000, grossSubtotal: 40_000, discountType: "AMOUNT", discountValue: 4_000, discountAmount: 4_000, subtotal: 36_000,
  });
  assert.deepEqual(calculateAdjustedOrderLine(product, {
    quantity: 2, unitPrice: 22_000, priceReference: "SALE_PRICE", discountType: "NONE", discountValue: 0,
  }), {
    price: 22_000, grossSubtotal: 44_000, discountType: "NONE", discountValue: 0, discountAmount: 0, subtotal: 44_000,
  });
});

test("gợi ý kho loại trùng và tìm đúng điện thoại nhà phân phối", () => {
  const suggestions = buildInventorySuggestions([
    { category: "Ống", unit: "cây", supplierName: "Nhựa Việt", supplierPhone: "0901000111" },
    { category: "Ống", unit: "cây", supplierName: "nhựa việt", supplierPhone: "" },
    { category: "Van", unit: "cái", supplierName: "Van Á Châu", supplierPhone: "0902000222" },
  ]);
  assert.deepEqual(suggestions.categories, ["Ống", "Van"]);
  assert.deepEqual(suggestions.units, ["cái", "cây"]);
  assert.equal(suggestions.suppliers.length, 2);
  assert.equal(findSupplier(suggestions.suppliers, "NHỰA VIỆT").phone, "0901000111");
});

test("phân quyền VietQR, xóa hóa đơn, audit, hoàn tác và bản nháp HĐĐT", () => {
  for (const role of ["OWNER", "ADMIN"]) {
    assert.equal(roleHasPermission(role, PERMISSIONS.PAYMENT_SETTINGS_MANAGE), true);
    assert.equal(roleHasPermission(role, PERMISSIONS.ORDERS_DELETE), true);
    assert.equal(roleHasPermission(role, PERMISSIONS.AUDIT_VIEW), true);
    assert.equal(roleHasPermission(role, PERMISSIONS.AUDIT_UNDO), true);
    assert.equal(roleHasPermission(role, PERMISSIONS.E_INVOICE_MANAGE), true);
  }
  for (const role of ["CASHIER", "WAREHOUSE", "ACCOUNTANT"]) {
    assert.equal(roleHasPermission(role, PERMISSIONS.PAYMENT_SETTINGS_MANAGE), false);
    assert.equal(roleHasPermission(role, PERMISSIONS.ORDERS_DELETE), false);
    assert.equal(roleHasPermission(role, PERMISSIONS.AUDIT_VIEW), false);
    assert.equal(roleHasPermission(role, PERMISSIONS.AUDIT_UNDO), false);
  }
  assert.equal(roleHasPermission("MANAGER", PERMISSIONS.AUDIT_VIEW), true);
  assert.equal(roleHasPermission("MANAGER", PERMISSIONS.AUDIT_UNDO), true);
  assert.equal(roleHasPermission("MANAGER", PERMISSIONS.PAYMENT_SETTINGS_MANAGE), false);
  assert.equal(roleHasPermission("ACCOUNTANT", PERMISSIONS.E_INVOICE_MANAGE), true);
  assert.equal(roleHasPermission("MANAGER", PERMISSIONS.E_INVOICE_MANAGE), false);
  assert.equal(roleHasPermission("OWNER", PERMISSIONS.AUDIT_DELETE), true);
  assert.equal(roleHasPermission("ADMIN", PERMISSIONS.AUDIT_DELETE), false);
});

test("API hóa đơn không làm lộ requestKey nội bộ", () => {
  const result = publicOrder({
    code: "HD-TEST",
    requestKey: "private-request-key",
    customerName: "Khách lẻ",
    subtotal: 10_000,
    total: 10_000,
    channel: "Tại quầy",
    payment: "Tiền mặt",
    status: "Đã hoàn thành",
    createdAt: new Date("2026-08-15T00:00:00Z"),
    items: [{ productId: "product-1", productName: "Ống nước", unit: "cây", purchasePrice: 5_000, price: 8_000, quantity: 2, subtotal: 16_000 }],
  });
  assert.equal(result.id, "HD-TEST");
  assert.equal(result.items[0].unit, "cây");
  assert.equal("requestKey" in result, false);
});

test("migration nâng cấp tính năng là mới nhất và tương thích dữ liệu cũ", async () => {
  assert.equal(LATEST_MIGRATION, "20260921000000_v300_multi_unit_decimal");
  const schema = await readFile(new URL("../prisma/schema.prisma", import.meta.url), "utf8");
  const hardeningMigration = await readFile(new URL("../prisma/migrations/20260815040000_cloud_hardening/migration.sql", import.meta.url), "utf8");
  const operationsMigration = await readFile(new URL("../prisma/migrations/20260815050000_operations_upgrade/migration.sql", import.meta.url), "utf8");
  const featureMigration = await readFile(new URL("../prisma/migrations/20260818000000_feature_upgrade/migration.sql", import.meta.url), "utf8");
  const saleStatusMigration = await readFile(new URL("../prisma/migrations/20260820000000_product_sale_status/migration.sql", import.meta.url), "utf8");
  const v2Migration = await readFile(new URL("../prisma/migrations/20260826000000_v2_soft_delete_orders/migration.sql", import.meta.url), "utf8");
  const a5Migration = await readFile(new URL("../prisma/migrations/20260831000000_a5_invoice_unit/migration.sql", import.meta.url), "utf8");
  const itemDiscountMigration = await readFile(new URL("../prisma/migrations/20260901000000_item_discounts/migration.sql", import.meta.url), "utf8");
  const v212Migration = await readFile(new URL("../prisma/migrations/20260912000000_v212_bank_name/migration.sql", import.meta.url), "utf8");
  const v214Migration = await readFile(new URL("../prisma/migrations/20260919000000_v214_order_returns/migration.sql", import.meta.url), "utf8");
  const v300Migration = await readFile(new URL("../prisma/migrations/20260921000000_v300_multi_unit_decimal/migration.sql", import.meta.url), "utf8");
  assert.doesNotMatch(schema, /model Branch|branchId/);
  assert.match(schema, /model StockReceipt/);
  assert.match(schema, /model AuditLog/);
  assert.match(schema, /@@unique\(\[storeId, phone\]\)/);
  assert.match(hardeningMigration, /DROP TABLE IF EXISTS "Branch"/);
  assert.match(operationsMigration, /CREATE TABLE "AuditLog"/);
  assert.match(operationsMigration, /Customer_storeId_phone_key/);
  assert.match(featureMigration, /ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true/);
  assert.match(featureMigration, /ADD COLUMN "eInvoiceStatus" TEXT NOT NULL DEFAULT 'NONE'/);
  assert.match(saleStatusMigration, /ADD COLUMN "isForSale" BOOLEAN NOT NULL DEFAULT true/);
  assert.match(v2Migration, /ADD COLUMN "isDeleted" BOOLEAN NOT NULL DEFAULT false/);
  assert.match(schema, /unit\s+String\s+@default\(""\)/);
  assert.match(a5Migration, /ALTER TABLE "OrderItem" ADD COLUMN "unit"/);
  assert.match(a5Migration, /FROM "Product" AS product/);
  assert.match(schema, /itemDiscountAmount\s+Int/);
  assert.match(schema, /grossSubtotal\s+Int/);
  assert.match(itemDiscountMigration, /ADD COLUMN "discountType" "DiscountType"/);
  assert.match(itemDiscountMigration, /SET "grossSubtotal" = "subtotal"/);
  assert.match(schema, /vietQrBankName\s+String\?/);
  assert.match(v212Migration, /ADD COLUMN "vietQrBankName" TEXT/);
  assert.match(schema, /status\s+String\s+@default\("Đã hoàn thành"\)/);
  assert.match(v214Migration, /WHEN "status" IN \('Đã hủy', 'Đã trả hàng'\) THEN 'Đã trả hàng'/);
  assert.match(v214Migration, /CHECK \("status" IN \('Đã hoàn thành', 'Đã trả hàng'\)\)/);
  assert.match(schema, /stock\s+Decimal\s+@default\(0\)\s+@db\.Decimal\(18, 6\)/);
  assert.match(schema, /secondaryUnit\s+String\?/);
  assert.match(schema, /conversionFactor\s+Decimal\?/);
  assert.match(schema, /baseQuantity\s+Decimal\s+@default\(0\)/);
  assert.match(v300Migration, /ALTER COLUMN "stock" TYPE DECIMAL\(18,6\)/);
  assert.match(v300Migration, /SET "baseQuantity" = "quantity"/);
  assert.match(v300Migration, /CREATE TRIGGER "OrderItem_fill_base_quantity"/);
});

test("v3.0 quy đổi đúng đơn vị bán và số lượng thập phân", () => {
  const product = {
    id: "pipe-1",
    name: "Ống 90 C1",
    unit: "Cây",
    secondaryUnit: "Mét",
    conversionFactor: 4,
    stock: 2,
    price: 40_000,
    listPrice: 48_000,
    purchasePrice: 28_000,
  };

  assert.deepEqual(resolveSaleUnit(product, "Mét", 4.5), {
    unit: "Mét",
    quantity: 4.5,
    baseQuantity: 1.125,
    conversionFactor: 4,
    availableQuantity: 8,
    price: 10_000,
    listPrice: 12_000,
    purchasePrice: 7_000,
  });
  assert.throws(() => resolveSaleUnit(product, "Cuộn", 1), /không hỗ trợ bán theo đơn vị/);

  const primaryLine = createCartLine(product);
  assert.equal(primaryLine.unit, "Cây");
  assert.equal(primaryLine.stock, 2);
  assert.equal(primaryLine.price, 40_000);
  const secondaryLine = switchCartLineUnit({ ...primaryLine, quantity: 1.125 }, "Mét", product);
  assert.equal(secondaryLine.unit, "Mét");
  assert.equal(secondaryLine.quantity, 4.5);
  assert.equal(secondaryLine.stock, 8);
  assert.equal(secondaryLine.price, 10_000);
});

test("POS có bước kiểm tra chiết khấu trước khi xác nhận thanh toán", async () => {
  const posPage = await readFile(new URL("../../src/pages/PosPage.jsx", import.meta.url), "utf8");
  const reviewModal = await readFile(new URL("../../src/components/CheckoutDiscountModal.jsx", import.meta.url), "utf8");
  const orderRoutes = await readFile(new URL("../src/routes/orders.routes.js", import.meta.url), "utf8");
  assert.match(posPage, /showDiscountReview/);
  assert.match(posPage, /openDiscountReview/);
  assert.match(posPage, /Chỉnh lại giá & chiết khấu/);
  assert.match(reviewModal, /Kiểm tra & chiết khấu/);
  assert.match(reviewModal, /Chiết khấu toàn hóa đơn/);
  assert.match(reviewModal, /Tiếp tục thanh toán/);
  assert.match(reviewModal, /expandedLines/);
  assert.match(reviewModal, /aria-expanded/);
  assert.match(reviewModal, /Chiết khấu mặt hàng/);
  assert.match(orderRoutes, /itemDiscountAmount/);
  assert.match(orderRoutes, /grossSubtotal/);
});

test("hóa đơn A4/A5 giữ QR, dùng font ổn định và chỉ có một vùng in", async () => {
  const invoice = await readFile(new URL("../../src/components/InvoiceDocument.jsx", import.meta.url), "utf8");
  const invoicePage = await readFile(new URL("../../src/pages/InvoicesPage.jsx", import.meta.url), "utf8");
  const saleSuccess = await readFile(new URL("../../src/components/SaleSuccessModal.jsx", import.meta.url), "utf8");
  const printDialog = await readFile(new URL("../../src/components/InvoicePrintDialog.jsx", import.meta.url), "utf8");
  const invoiceImage = await readFile(new URL("../../src/utils/invoiceCanvas.js", import.meta.url), "utf8");
  const defaultQr = await readFile(new URL("../../src/utils/defaultPaymentQr.js", import.meta.url), "utf8");
  const printCss = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");
  const vietQr = await readFile(new URL("../../src/utils/vietqr.js", import.meta.url), "utf8");
  assert.match(invoice, /ĐẠI LÝ ĐĂNG HƯƠNG/);
  assert.doesNotMatch(invoice, />QR thanh toán chung</);
  assert.match(invoice, /ĐVT/);
  assert.match(invoice, /Thành tiền \(bằng chữ\)/);
  assert.match(invoice, /DEFAULT_PAYMENT_QR_PATH/);
  assert.match(invoice, /shapeRendering="crispEdges"/);
  assert.doesNotMatch(invoice, /flowpos-default-qr\.png/);
  assert.match(invoice, /bankName.*BIDV/);
  assert.match(invoicePage, /Hiện QR hóa đơn/);
  assert.match(invoicePage, /> In hóa đơn</);
  assert.match(saleSuccess, /> In hóa đơn</);
  assert.doesNotMatch(invoicePage, /window\.print/);
  assert.doesNotMatch(saleSuccess, /window\.print/);
  assert.match(printDialog, /Hóa đơn A4/);
  assert.match(printDialog, /Hóa đơn A5/);
  assert.match(printDialog, /createPortal/);
  assert.match(printDialog, /flowpos-print-portal/);
  assert.match(printDialog, /waitForPrintDocument/);
  assert.match(printDialog, /frame\.contentWindow\.print\(\)/);
  assert.match(printDialog, /shareInvoice/);
  assert.match(printDialog, /shareInvoice\(source, order\.id, paperSize\)/);
  assert.match(printDialog, /Output Size A4/);
  assert.match(printDialog, /driverPaper/);
  assert.match(printDialog, /@page \{ size: \$\{driverPaper\} portrait/);
  assert.equal((printDialog.match(/\.print\(\)/g) || []).length, 1);
  assert.match(invoiceImage, /const PAGE_WIDTH = 1748/);
  assert.match(invoiceImage, /const PAGE_HEIGHT = 2480/);
  assert.match(invoiceImage, /drawDefaultPaymentQr/);
  assert.doesNotMatch(invoiceImage, /invoice-a5-general-qr img/);
  assert.match(defaultQr, /DEFAULT_PAYMENT_QR_MATRIX/);
  assert.match(defaultQr, /DEFAULT_PAYMENT_QR_QUIET_ZONE = 4/);
  assert.match(defaultQr, /6304EAC9/);
  assert.match(invoiceImage, /A4: \{[\s\S]*side: 72, left: 5, right: 30, top: 4/);
  assert.match(invoiceImage, /A5: \{[\s\S]*side: 0, left: 0, right: 0, top: 24/);
  assert.doesNotMatch(invoiceImage, /foreignObject/);
  assert.match(invoiceImage, /loadSafeImage/);
  assert.match(invoiceImage, /navigator\.share/);
  assert.match(invoiceImage, /createA4CarrierPdf/);
  assert.match(invoiceImage, /makeA4FullPageJpeg/);
  assert.match(invoiceImage, /profile\.cols\[0\] \+ profile\.cols\[1\] \+ profile\.cols\[2\]/);
  assert.match(invoiceImage, /\/MediaBox \[0 0 595\.28 841\.89\]/);
  assert.match(invoiceImage, /a4\.width = 2480/);
  assert.match(invoiceImage, /a4\.height = 3508/);
  assert.match(invoiceImage, /application\/pdf/);
  assert.match(invoiceImage, /storeTitleSize: 54/);
  assert.match(invoiceImage, /storeTitleSize: 58/);
  assert.match(invoiceImage, /qrSize: 160/);
  assert.match(invoiceImage, /qrSize: 240/);
  assert.match(invoiceImage, /storeTextSize: 30/);
  assert.match(invoiceImage, /metaSize: 34/);
  assert.match(invoiceImage, /metaSize: 31/);
  assert.match(invoiceImage, /index === storeLines\.length - 1 \? 2 : 1/);
  assert.match(invoiceImage, /tableHeaderSize: 30/);
  assert.match(invoiceImage, /tableHeaderSize: 38/);
  assert.match(invoiceImage, /bodySize: 33, numericSize: 33/);
  assert.match(invoiceImage, /bodySize: 48, numericSize: 41/);
  assert.match(invoiceImage, /tableHeaderHeight: 60/);
  assert.match(invoiceImage, /rowMin: 60, discountRowMin: 84/);
  assert.match(invoiceImage, /measureClosingHeight/);
  assert.match(invoiceImage, /parsed\.discounts\.join\("   \|   "\)/);
  assert.match(invoiceImage, /drawPriceCell/);
  assert.match(invoice, /normalizedPaperSize === "a5" && item\.discountAmount > 0/);
  assert.match(invoice, /normalizedPaperSize === "a4" && item\.discountAmount > 0/);
  assert.match(invoiceImage, /"image\/jpeg", 1/);
  assert.match(vietQr, /qr_only\.png/);
  assert.match(printCss, /@page flowpos-a4 \{ size: A4 portrait; margin: 7mm 7mm 12mm 4mm; \}/);
  assert.match(printCss, /@page flowpos-a5 \{ size: A5 portrait; margin: 8mm; \}/);
  assert.match(printCss, /body > #flowpos-print-portal/);
  assert.match(printCss, /position: static !important/);
  assert.match(printCss, /font-family: Arial, Helvetica, sans-serif/);
  assert.match(printCss, /padding: 2mm 0/);
  assert.match(printCss, /\.invoice-a5-summary-group \{ break-inside: avoid; page-break-inside: avoid; \}/);
  assert.match(invoice, /className="invoice-a5-summary-group"/);
  assert.match(printCss, /width: 16\.5mm; height: 16\.5mm/);
  assert.match(printCss, /width: 13\.5mm; height: 13\.5mm/);
  assert.match(printCss, /font-size: 16\.25px/);
  assert.match(printCss, /opacity: 1 !important/);
  assert.match(printCss, /background: #fed7aa !important/);
  assert.match(printCss, /width: 132mm !important/);
  assert.match(printCss, /table-header-group/);
  assert.doesNotMatch(printCss, /invoice-a5-page[^}]*Be Vietnam Pro/);
  assert.doesNotMatch(invoice, /min-w-140/);
  assert.equal(vietnameseMoneyWords(5_485_617), "Năm triệu bốn trăm tám mươi lăm nghìn sáu trăm mười bảy đồng");
});

test("sản phẩm ngừng kinh doanh bị chặn ở POS và giao diện không lộ giá nhập", async () => {
  const orderRoutes = await readFile(new URL("../src/routes/orders.routes.js", import.meta.url), "utf8");
  const posPage = await readFile(new URL("../../src/pages/PosPage.jsx", import.meta.url), "utf8");
  assert.match(orderRoutes, /isForSale: true/);
  assert.match(posPage, /product\.isForSale !== false/);
  assert.doesNotMatch(posPage, /Giá nhập/);
  assert.doesNotMatch(posPage, /NPP:/);
  assert.match(posPage, /auto-fill,minmax\(150px,1fr\)/);
  assert.match(posPage, /showMobileCart/);
  assert.match(posPage, /Xem thêm/);
  assert.match(posPage, /searchRelevance/);
  assert.match(posPage, /QuantityControl/);
  assert.match(posPage, /aria-invalid/);
  assert.match(posPage, /hasQuantityErrors/);
  assert.match(posPage, /desktopCartListRef/);
  assert.match(posPage, /mobileCartListRef/);
  assert.match(posPage, /scrollCartToEnd/);
  assert.match(posPage, /md:sticky md:top-20 md:flex/);
  assert.match(posPage, /md:grid-cols-\[minmax\(0,1fr\)_340px\]/);
  assert.match(posPage, /md:hidden/);
  assert.match(posPage, /closeSidebar\?\.\(\)/);
  const app = await readFile(new URL("../../src/App.jsx", import.meta.url), "utf8");
  assert.match(app, /overflow-x-clip/);
  assert.doesNotMatch(app, /overflow-x-hidden/);
});

test("sidebar tablet đóng mở đúng, khóa cuộn mobile và topbar tối giản", async () => {
  const sidebar = await readFile(new URL("../../src/components/Sidebar.jsx", import.meta.url), "utf8");
  const topbar = await readFile(new URL("../../src/components/Topbar.jsx", import.meta.url), "utf8");
  const app = await readFile(new URL("../../src/App.jsx", import.meta.url), "utf8");
  const manifest = JSON.parse(await readFile(new URL("../../public/manifest.webmanifest", import.meta.url), "utf8"));
  const serviceWorker = await readFile(new URL("../../public/sw.js", import.meta.url), "utf8");
  assert.match(sidebar, /window\.innerWidth < 1024/);
  assert.doesNotMatch(sidebar, /PwaInstallButton/);
  assert.match(sidebar, /z-70/);
  assert.doesNotMatch(sidebar, /lg:translate-x-0/);
  assert.match(topbar, /aria-expanded=\{menuOpen\}/);
  assert.doesNotMatch(topbar, /Tìm đơn hàng, vật tư/);
  assert.doesNotMatch(topbar, /<Search/);
  assert.match(app, /menuOpen \? "lg:pl-68" : "lg:pl-0"/);
  assert.match(app, /max-width: 1366px/);
  assert.match(app, /onPointerDownCapture/);
  assert.match(sidebar, /onChange\(item\.id\); onClose\(\)/);
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.icons.some((icon) => icon.sizes === "512x512"), true);
  assert.match(serviceWorker, /url\.pathname\.startsWith\("\/api\/"\)/);
  assert.match(serviceWorker, /notificationclick/);
});

test("tất cả tìm kiếm dùng tiếng Việt không dấu và có nút xóa", async () => {
  const searchField = await readFile(new URL("../../src/components/SearchField.jsx", import.meta.url), "utf8");
  const pos = await readFile(new URL("../../src/pages/PosPage.jsx", import.meta.url), "utf8");
  const inventory = await readFile(new URL("../../src/pages/InventoryPage.jsx", import.meta.url), "utf8");
  const customers = await readFile(new URL("../../src/pages/CustomersPage.jsx", import.meta.url), "utf8");
  const invoices = await readFile(new URL("../../src/pages/InvoicesPage.jsx", import.meta.url), "utf8");
  const stockReceipt = await readFile(new URL("../../src/components/BulkStockReceiptModal.jsx", import.meta.url), "utf8");
  const orderRoutes = await readFile(new URL("../src/routes/orders.routes.js", import.meta.url), "utf8");
  assert.match(searchField, /title="Xóa tìm kiếm"/);
  assert.match(searchField, /onChange\(""\)/);
  for (const source of [pos, inventory, customers, invoices, stockReceipt]) {
    assert.match(source, /SearchField/);
    assert.match(source, /searchRelevance/);
  }
  assert.match(invoices, /\/api\/orders\?search=/);
  assert.match(orderRoutes, /searchRelevance/);
  assert.match(orderRoutes, /take: search \? 5_000 : 500/);
});

test("thêm hàng để trống số và cho nhập giá bán độc lập", async () => {
  const productForm = await readFile(new URL("../../src/components/ProductFormModal.jsx", import.meta.url), "utf8");
  const productRoutes = await readFile(new URL("../src/routes/products.routes.js", import.meta.url), "utf8");
  const stockRoutes = await readFile(new URL("../src/routes/stock-receipts.routes.js", import.meta.url), "utf8");
  assert.match(productForm, /purchasePrice: ""/);
  assert.match(productForm, /price: ""/);
  assert.match(productForm, /stock: ""/);
  assert.match(productForm, /minStock: ""/);
  assert.match(productForm, /Tính giá bán theo giá niêm yết/);
  assert.match(productForm, /readOnly=\{usesSaleDiscount\}/);
  assert.match(productRoutes, /saleDiscountPercent: z\.union/);
  assert.match(stockRoutes, /saleDiscountPercent: z\.union/);
});

test("v2 tinh giản giao diện và thông báo đã đọc tự biến mất", async () => {
  const posPage = await readFile(new URL("../../src/pages/PosPage.jsx", import.meta.url), "utf8");
  const dashboard = await readFile(new URL("../../src/pages/DashboardPage.jsx", import.meta.url), "utf8");
  const inventory = await readFile(new URL("../../src/pages/InventoryPage.jsx", import.meta.url), "utf8");
  const notifications = await readFile(new URL("../../src/components/NotificationCenter.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(posPage, /categories\.map/);
  assert.doesNotMatch(dashboard, /Cửa hàng đang vận hành ổn định/);
  assert.doesNotMatch(inventory, /<h2[^>]*>Kho & vật tư/);
  assert.match(notifications, /visibleNotifications/);
  assert.match(notifications, /dismissAll/);
});

test("xóa hóa đơn là xóa vĩnh viễn, không hoàn kho và không thể hoàn tác", async () => {
  const orderRoutes = await readFile(new URL("../src/routes/orders.routes.js", import.meta.url), "utf8");
  const auditRoutes = await readFile(new URL("../src/routes/audit-logs.routes.js", import.meta.url), "utf8");
  assert.match(orderRoutes, /tx\.order\.delete\(\{ where: \{ id: current\.id \} \}\)/);
  assert.match(orderRoutes, /stockRestored: false, permanent: true/);
  assert.doesNotMatch(orderRoutes, /data: \{ isDeleted: true \}/);
  assert.doesNotMatch(auditRoutes, /ORDER_DELETE: \{ entityType: "Order", restoreAction: "ORDER_RESTORE" \}/);
});

test("bán hàng thành công được lưu ở chuông và gửi thông báo thiết bị khi đã cho phép", async () => {
  const posPage = await readFile(new URL("../../src/pages/PosPage.jsx", import.meta.url), "utf8");
  const notificationCenter = await readFile(new URL("../../src/components/NotificationCenter.jsx", import.meta.url), "utf8");
  const deviceNotifications = await readFile(new URL("../../src/utils/deviceNotifications.js", import.meta.url), "utf8");
  assert.match(posPage, /announceSaleCompleted\(order, user\.storeName\)/);
  assert.match(notificationCenter, /Bật thông báo trên thiết bị/);
  assert.match(notificationCenter, /flowpos\.notifications\.sales/);
  assert.match(deviceNotifications, /registration\.showNotification/);
});

test("nhập Excel hỗ trợ 5.000 sản phẩm và chia lô Neon", async () => {
  const productRoutes = await readFile(new URL("../src/routes/products.routes.js", import.meta.url), "utf8");
  const excelTools = await readFile(new URL("../../src/components/ProductExcelTools.jsx", import.meta.url), "utf8");
  const inventory = await readFile(new URL("../../src/pages/InventoryPage.jsx", import.meta.url), "utf8");
  assert.match(productRoutes, /max\(5_000\)/);
  assert.match(productRoutes, /IMPORT_CHUNK_SIZE = 200/);
  assert.match(excelTools, /tối đa 5\.000 sản phẩm/i);
  assert.match(excelTools, /Nhập\/Xuất Excel/);
  assert.match(excelTools, /if \(!open\)/);
  assert.match(excelTools, /Thu gọn/);
  assert.match(inventory, /\["OWNER", "ADMIN"\]\.includes\(user\?\.role\)/);
  assert.match(inventory, /canUseExcel && <ProductExcelTools/);
});

test("màn hình nhập kho mobile có tab riêng, cuộn độc lập và chia lô sản phẩm", async () => {
  const stockModal = await readFile(new URL("../../src/components/BulkStockReceiptModal.jsx", import.meta.url), "utf8");
  assert.match(stockModal, /mobileView/);
  assert.match(stockModal, /Chọn hàng/);
  assert.match(stockModal, /Phiếu nhập \(\{lines\.length\}\)/);
  assert.match(stockModal, /h-\[100dvh\]/);
  assert.match(stockModal, /overscroll-contain/);
  assert.match(stockModal, /visibleCount/);
  assert.match(stockModal, /grid-cols-2/);
  assert.match(stockModal, /Chỉnh giá/);
  assert.match(stockModal, /expandedRows/);
  assert.doesNotMatch(stockModal, />Nhà phân phối</);
  assert.doesNotMatch(stockModal, />Điện thoại NPP</);
  assert.match(stockModal, /text-3xl/);
  assert.match(stockModal, /h-14 text-lg/);
  assert.match(stockModal, /text-lg font-extrabold text-white/);
});

test("kho dùng card trên điện thoại và ẩn nhà phân phối khỏi luồng hằng ngày", async () => {
  const inventory = await readFile(new URL("../../src/pages/InventoryPage.jsx", import.meta.url), "utf8");
  const productForm = await readFile(new URL("../../src/components/ProductFormModal.jsx", import.meta.url), "utf8");
  const productDetails = await readFile(new URL("../../src/components/ProductDetailsModal.jsx", import.meta.url), "utf8");
  assert.match(inventory, /md:hidden/);
  assert.match(inventory, /hidden overflow-x-auto md:block/);
  assert.doesNotMatch(inventory, /Quản lý nhà phân phối/);
  assert.doesNotMatch(productForm, />Nhà phân phối/);
  assert.doesNotMatch(productForm, />Điện thoại nhà phân phối/);
  assert.doesNotMatch(productDetails, /> Nhà phân phối/);
});

test("giữ chỉnh giá, báo cáo theo ngày và nhật ký nâng cao sau khi lên v3.0", async () => {
  const posPage = await readFile(new URL("../../src/pages/PosPage.jsx", import.meta.url), "utf8");
  const reports = await readFile(new URL("../../src/pages/ReportsPage.jsx", import.meta.url), "utf8");
  const inventory = await readFile(new URL("../../src/pages/InventoryPage.jsx", import.meta.url), "utf8");
  const excelTools = await readFile(new URL("../../src/components/ProductExcelTools.jsx", import.meta.url), "utf8");
  const dashboard = await readFile(new URL("../../src/pages/DashboardPage.jsx", import.meta.url), "utf8");
  const sidebar = await readFile(new URL("../../src/components/Sidebar.jsx", import.meta.url), "utf8");
  const printDialog = await readFile(new URL("../../src/components/InvoicePrintDialog.jsx", import.meta.url), "utf8");

  assert.equal((posPage.match(/useState\("Tiền mặt"\)/g) || []).length, 1);
  assert.match(posPage, /setPaymentMethod\("Tiền mặt"\)/);
  assert.doesNotMatch(reports, /Sản phẩm có lượng tồn thấp/);
  assert.match(inventory, /categoryFilter/);
  assert.match(inventory, /SKU_ASC/);
  assert.match(inventory, /Mã A–Z/);
  assert.doesNotMatch(excelTools, /Nhà phân phối|Điện thoại NPP/);
  assert.doesNotMatch(dashboard, /So với tuần trước|Mục tiêu tháng này|Cần nhập thêm hàng|Tổng số nhân viên/);
  assert.doesNotMatch(dashboard, /Hết hàng được ưu tiên/);
  assert.match(sidebar, /v3\.0\.0/);
  assert.doesNotMatch(sidebar, /TABLET POS/);
  assert.doesNotMatch(printDialog, /FlowPOS sẽ căn đúng bố cục|Bố cục nhỏ gọn/);
  assert.match(printDialog, /printMessage/);
});

test("v2.13 cập nhật Excel, VietQR, hóa đơn và chi tiết thiếu giá nhập", async () => {
  const excelTools = await readFile(new URL("../../src/components/ProductExcelTools.jsx", import.meta.url), "utf8");
  const productForm = await readFile(new URL("../../src/components/ProductFormModal.jsx", import.meta.url), "utf8");
  const stockModal = await readFile(new URL("../../src/components/BulkStockReceiptModal.jsx", import.meta.url), "utf8");
  const setupRoutes = await readFile(new URL("../src/routes/setup.routes.js", import.meta.url), "utf8");
  const invoices = await readFile(new URL("../../src/pages/InvoicesPage.jsx", import.meta.url), "utf8");
  const team = await readFile(new URL("../../src/pages/TeamPage.jsx", import.meta.url), "utf8");
  const notifications = await readFile(new URL("../../src/components/NotificationCenter.jsx", import.meta.url), "utf8");
  const profitReport = await readFile(new URL("../../src/components/ProfitReport.jsx", import.meta.url), "utf8");
  const reportRoutes = await readFile(new URL("../src/routes/reports.routes.js", import.meta.url), "utf8");
  const printCss = await readFile(new URL("../../src/index.css", import.meta.url), "utf8");
  const invoiceImage = await readFile(new URL("../../src/utils/invoiceCanvas.js", import.meta.url), "utf8");

  assert.match(excelTools, /Trạng thái kinh doanh/);
  assert.match(excelTools, /Ngừng kinh doanh/);
  assert.match(excelTools, /isForSale === undefined \? \{\} : \{ isForSale \}/);
  assert.match(excelTools, /trim\(\) \|\| "Cái"/);
  assert.match(productForm, /unit: "Cái"/);
  assert.match(stockModal, /unit: "Cái"/);
  assert.match(setupRoutes, /unit: z\.string\(\)\.trim\(\)\.min\(1\)\.max\(30\)\.default\("Cái"\)/);

  assert.doesNotMatch(invoices, /HĐ điện tử|EInvoiceDraftModal|VietQrSettingsModal/);
  assert.match(team, /Cấu hình VietQR/);
  assert.match(team, /PAYMENT_SETTINGS_MANAGE/);
  assert.match(team, /VietQrSettingsModal/);
  assert.doesNotMatch(notifications, /EINVOICE_DRAFT|FileClock/);
  assert.match(notifications, /page: "team"/);

  assert.match(printCss, /invoice-paper-a5 \.invoice-a5-meta \{ font-size: 13\.5px/);
  assert.match(printCss, /invoice-paper-a5 \.invoice-a5-meta p:nth-child\(even\) \{ white-space: nowrap/);
  assert.match(printCss, /invoice-paper-a4 \.invoice-a5-meta \{ font-size: 14px/);
  assert.match(invoiceImage, /metaSize: 34[\s\S]*totalNumericSize: 34/);
  assert.match(invoiceImage, /metaSize: 31[\s\S]*totalNumericSize: 41/);
  assert.match(invoiceImage, /profile === PRINT_PROFILES\.A5 && column === 1 \? 1 : 2/);
  assert.match(invoiceImage, /maxLines: 2/);

  assert.match(profitReport, /> Xem<\/button>/);
  assert.match(profitReport, /Mặt hàng chưa có giá nhập/);
  assert.match(reportRoutes, /missingCostItems/);
  assert.match(reportRoutes, /slice\(0, 500\)/);

  const createdAt = new Date("2026-09-18T02:00:00Z");
  const result = buildProfitReport([{ code: "HD-001", customerName: "Khách A", total: 80_000, createdAt, items: [
    { productId: "product-1", productName: "Ống 21", purchasePrice: 0, quantity: 2, subtotal: 80_000 },
  ] }], new Date("2026-09-19T02:00:00Z"));
  assert.equal(result.missingCostLines, 1);
  assert.equal(result.missingCostItems[0].orderId, "HD-001");
  assert.equal(result.missingCostItems[0].productName, "Ống 21");
});

test("v2.14 chỉ dùng hoàn thành/trả hàng và đồng bộ kho, doanh thu", async () => {
  const orderRoutes = await readFile(new URL("../src/routes/orders.routes.js", import.meta.url), "utf8");
  const reportRoutes = await readFile(new URL("../src/routes/reports.routes.js", import.meta.url), "utf8");
  const dashboardRoutes = await readFile(new URL("../src/routes/dashboard.routes.js", import.meta.url), "utf8");
  const setupRoutes = await readFile(new URL("../src/routes/setup.routes.js", import.meta.url), "utf8");
  const invoicePage = await readFile(new URL("../../src/pages/InvoicesPage.jsx", import.meta.url), "utf8");
  const reportBuilder = await readFile(new URL("../../src/components/CustomReportBuilder.jsx", import.meta.url), "utf8");
  const auditPanel = await readFile(new URL("../../src/components/AuditLogPanel.jsx", import.meta.url), "utf8");
  const notifications = await readFile(new URL("../../src/components/NotificationCenter.jsx", import.meta.url), "utf8");

  assert.match(orderRoutes, /const statuses = \["Đã hoàn thành", "Đã trả hàng"\]/);
  assert.match(orderRoutes, /status: "Đã hoàn thành"/);
  assert.match(orderRoutes, /const returning = status === "Đã trả hàng"/);
  assert.match(orderRoutes, /stock: \{ increment: item\.baseQuantity \}/);
  assert.match(orderRoutes, /stock: \{ decrement: item\.baseQuantity \}/);
  assert.match(orderRoutes, /totalSpent: Math\.max\(0, customer\.totalSpent - current\.total\)/);
  assert.match(orderRoutes, /revenueAdjusted: true/);
  assert.doesNotMatch(orderRoutes, /const statuses = \[[^\]]*Đang giao/);

  assert.match(invoicePage, /useState\("Đã hoàn thành"\)/);
  assert.match(invoicePage, /Xác nhận trả hàng cho hóa đơn/);
  assert.match(invoicePage, /Hàng hóa KHÔNG được cộng lại kho/);
  assert.match(invoicePage, /Thao tác này không thể hoàn tác/);
  assert.match(reportRoutes, /status: "Đã hoàn thành"/);
  assert.match(reportRoutes, /returnedAmount/);
  assert.match(dashboardRoutes, /status: "Đã hoàn thành"/);
  assert.match(reportBuilder, /\["COMPLETED", "Đã hoàn thành"\]/);
  assert.match(reportBuilder, /\["RETURNED", "Đã trả hàng"\]/);
  assert.match(setupRoutes, /normalizeLegacyOrderStatus/);
  assert.match(auditPanel, /Hóa đơn đã xóa bị loại vĩnh viễn và không thể hoàn tác/);
  assert.doesNotMatch(notifications, /Đang giao|đơn hàng cần theo dõi/);
});

test("tab hóa đơn giữ bố cục hai cột từ màn hình máy tính bảng", async () => {
  const invoicePage = await readFile(new URL("../../src/pages/InvoicesPage.jsx", import.meta.url), "utf8");
  assert.match(invoicePage, /md:grid-cols-\[minmax\(260px,32%\)_minmax\(0,1fr\)\]/);
  assert.match(invoicePage, /lg:grid-cols-\[300px_minmax\(0,1fr\)\]/);
  assert.match(invoicePage, /md:sticky md:top-24/);
  assert.match(invoicePage, /<section className="min-w-0 overflow-hidden/);
});

test("phân tích nhịp bán không kết luận tồn lâu khi cửa hàng mới hoạt động", () => {
  const now = new Date("2026-09-19T12:00:00Z");
  const products = [
    { id: "fast", sku: "SP000001", name: "Ống 90 C1", category: "Ống", unit: "Cây", stock: 0, minStock: 1, createdAt: "2026-09-10T00:00:00Z" },
    { id: "single", sku: "SP000002", name: "Van 21", category: "Van", unit: "Cái", stock: 1, minStock: 0, createdAt: "2026-09-10T00:00:00Z" },
    { id: "idle", sku: "SP000003", name: "Băng tan", category: "Phụ kiện", unit: "Cuộn", stock: 20, minStock: 2, createdAt: "2026-09-10T00:00:00Z" },
  ];
  const analysis = buildInventoryVelocity({
    products,
    orders: [
      { id: "o1", createdAt: "2026-09-12T03:00:00Z", items: [{ productId: "fast", quantity: 1, subtotal: 10_000 }, { productId: "single", quantity: 1, subtotal: 5_000 }] },
      { id: "o2", createdAt: "2026-09-16T03:00:00Z", items: [{ productId: "fast", quantity: 2, subtotal: 20_000 }] },
    ],
    requestedDays: 30,
    storeCreatedAt: "2026-09-10T00:00:00Z",
    now,
  });
  const fast = analysis.products.find((item) => item.id === "fast");
  const single = analysis.products.find((item) => item.id === "single");
  assert.equal(analysis.observedDays, 10);
  assert.equal(analysis.dataConfidence, "LOW");
  assert.equal(fast.isFast, true);
  assert.equal(fast.needsReorder, true);
  assert.equal(fast.confidence, "LOW");
  assert.equal(single.isFast, false);
  assert.equal(analysis.summary.slowMoving, 0);
});

test("phân tích nhịp bán trì hoãn cảnh báo hàng mùa vụ đến 90 ngày", () => {
  const now = new Date("2026-09-19T12:00:00Z");
  const base = {
    orders: [], inbound: [], requestedDays: 90, now,
    storeCreatedAt: "2026-01-01T00:00:00Z",
  };
  const products = [
    { id: "regular", sku: "SP000010", name: "Ống PVC 21", category: "Ống", unit: "Cây", stock: 10, minStock: 1, createdAt: "2026-01-01T00:00:00Z" },
    { id: "seasonal", sku: "SP000011", name: "Quạt treo tường", category: "Quạt", unit: "Cái", stock: 5, minStock: 1, createdAt: "2026-08-01T00:00:00Z" },
  ];
  const analysis = buildInventoryVelocity({ ...base, products });
  assert.equal(analysis.products.find((item) => item.id === "regular").isSlow, true);
  assert.equal(analysis.products.find((item) => item.id === "seasonal").seasonalHint, true);
  assert.equal(analysis.products.find((item) => item.id === "seasonal").isSlow, false);
});

test("v2.15 có báo cáo nhịp bán, gợi ý nhập và xuất Excel", async () => {
  const reportsPage = await readFile(new URL("../../src/pages/ReportsPage.jsx", import.meta.url), "utf8");
  const velocityReport = await readFile(new URL("../../src/components/InventoryVelocityReport.jsx", import.meta.url), "utf8");
  const reportRoutes = await readFile(new URL("../src/routes/reports.routes.js", import.meta.url), "utf8");
  const velocityEngine = await readFile(new URL("../src/utils/inventory-velocity.js", import.meta.url), "utf8");
  assert.match(reportsPage, /Nhịp bán/);
  assert.match(velocityReport, /Tín hiệu bán tốt/);
  assert.match(velocityReport, /Cần nhập sớm/);
  assert.match(velocityReport, /Chậm luân chuyển/);
  assert.match(velocityReport, /không kết luận tồn lâu trước 30 ngày/);
  assert.match(velocityReport, /Mùa vụ\?/);
  assert.match(velocityReport, /XLSX\.writeFile/);
  assert.match(reportRoutes, /\/inventory-velocity/);
  assert.match(reportRoutes, /status: "Đã hoàn thành"/);
  assert.match(velocityEngine, /slowThreshold = seasonalHint \? 90 : 30/);
});

test("v2.12 có tên ngân hàng, khoảng ngày báo cáo và xóa nhật ký có chọn", async () => {
  const paymentRoutes = await readFile(new URL("../src/routes/payment-settings.routes.js", import.meta.url), "utf8");
  const reportRoutes = await readFile(new URL("../src/routes/reports.routes.js", import.meta.url), "utf8");
  const reportBuilder = await readFile(new URL("../../src/components/CustomReportBuilder.jsx", import.meta.url), "utf8");
  const invoice = await readFile(new URL("../../src/components/InvoiceDocument.jsx", import.meta.url), "utf8");
  const auditRoutes = await readFile(new URL("../src/routes/audit-logs.routes.js", import.meta.url), "utf8");
  const auditPanel = await readFile(new URL("../../src/components/AuditLogPanel.jsx", import.meta.url), "utf8");
  const productRoutes = await readFile(new URL("../src/routes/products.routes.js", import.meta.url), "utf8");
  assert.match(paymentRoutes, /bankName/);
  assert.match(paymentRoutes, /vietQrBankName\?\.trim\(\) \|\| "BIDV"/);
  assert.match(invoice, /bankName = paymentSettings\?\.bankName\?\.trim\(\) \|\| "BIDV"/);
  assert.match(reportRoutes, /from: z\.string\(\)\.regex/);
  assert.match(reportRoutes, /to: z\.string\(\)\.regex/);
  assert.match(reportBuilder, /type="date"/);
  assert.match(auditRoutes, /router\.post\("\/bulk-delete"/);
  assert.match(auditRoutes, /PRODUCT_UPDATE_UNDO/);
  assert.match(auditRoutes, /CUSTOMER_UPDATE_UNDO/);
  assert.match(auditPanel, /Chọn để xóa/);
  assert.match(auditPanel, /Có thể hoàn tác/);
  assert.match(productRoutes, /failed: 0/);
});

test("đăng ký OWNER đầu tiên được khóa trong transaction PostgreSQL", async () => {
  const authRoute = await readFile(new URL("../src/routes/auth.routes.js", import.meta.url), "utf8");
  assert.match(authRoute, /pg_advisory_xact_lock\(15005001\)::text/);
  assert.match(authRoute, /await tx\.user\.count\(\)/);
  assert.match(authRoute, /OWNER_REGISTER/);
});
