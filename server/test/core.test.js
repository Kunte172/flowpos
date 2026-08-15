import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

process.env.DATABASE_URL ||= "postgresql://test:test@127.0.0.1:9/test";
process.env.DIRECT_URL ||= process.env.DATABASE_URL;
process.env.JWT_ACCESS_SECRET ||= "test-secret-with-at-least-thirty-two-characters";

const { calculateProductPricing } = await import("../src/utils/pricing.js");
const { calculateDiscount } = await import("../src/routes/orders.routes.js");
const { PERMISSIONS, roleHasPermission } = await import("../src/config/rbac.js");
const { publicOrder } = await import("../src/utils/order.js");
const { LATEST_MIGRATION } = await import("../src/config/database.js");
const { buildInventorySuggestions, findSupplier } = await import("../../src/utils/inventorySuggestions.js");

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
});

test("tính chiết khấu đơn theo phần trăm và số tiền", () => {
  assert.deepEqual(calculateDiscount(100_000, "PERCENT", 10), { discountAmount: 10_000, total: 90_000 });
  assert.deepEqual(calculateDiscount(100_000, "AMOUNT", 150_000), { discountAmount: 100_000, total: 0 });
  assert.throws(() => calculateDiscount(100_000, "PERCENT", 101));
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

test("chỉ OWNER và ADMIN quản lý VietQR, xóa hóa đơn và xem audit", () => {
  for (const role of ["OWNER", "ADMIN"]) {
    assert.equal(roleHasPermission(role, PERMISSIONS.PAYMENT_SETTINGS_MANAGE), true);
    assert.equal(roleHasPermission(role, PERMISSIONS.ORDERS_DELETE), true);
    assert.equal(roleHasPermission(role, PERMISSIONS.AUDIT_VIEW), true);
  }
  for (const role of ["MANAGER", "CASHIER", "WAREHOUSE", "ACCOUNTANT"]) {
    assert.equal(roleHasPermission(role, PERMISSIONS.PAYMENT_SETTINGS_MANAGE), false);
    assert.equal(roleHasPermission(role, PERMISSIONS.ORDERS_DELETE), false);
    assert.equal(roleHasPermission(role, PERMISSIONS.AUDIT_VIEW), false);
  }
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
    status: "Đã thanh toán",
    createdAt: new Date("2026-08-15T00:00:00Z"),
    items: [],
  });
  assert.equal(result.id, "HD-TEST");
  assert.equal("requestKey" in result, false);
});

test("migration nâng cấp vận hành là mới nhất, có audit và đã dọn chi nhánh", async () => {
  assert.equal(LATEST_MIGRATION, "20260815050000_operations_upgrade");
  const schema = await readFile(new URL("../prisma/schema.prisma", import.meta.url), "utf8");
  const hardeningMigration = await readFile(new URL("../prisma/migrations/20260815040000_cloud_hardening/migration.sql", import.meta.url), "utf8");
  const operationsMigration = await readFile(new URL("../prisma/migrations/20260815050000_operations_upgrade/migration.sql", import.meta.url), "utf8");
  assert.doesNotMatch(schema, /model Branch|branchId/);
  assert.match(schema, /model StockReceipt/);
  assert.match(schema, /model AuditLog/);
  assert.match(schema, /@@unique\(\[storeId, phone\]\)/);
  assert.match(hardeningMigration, /DROP TABLE IF EXISTS "Branch"/);
  assert.match(operationsMigration, /CREATE TABLE "AuditLog"/);
  assert.match(operationsMigration, /Customer_storeId_phone_key/);
});

test("đăng ký OWNER đầu tiên được khóa trong transaction PostgreSQL", async () => {
  const authRoute = await readFile(new URL("../src/routes/auth.routes.js", import.meta.url), "utf8");
  assert.match(authRoute, /pg_advisory_xact_lock/);
  assert.match(authRoute, /await tx\.user\.count\(\)/);
  assert.match(authRoute, /OWNER_REGISTER/);
});
