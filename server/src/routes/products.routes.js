import { Router } from "express";
import { z } from "zod";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeAnyPermission, authorizePermission } from "../middleware/authorize.js";
import { HttpError } from "../utils/http-error.js";
import { calculateProductPricing } from "../utils/pricing.js";
import { fillMissingProductSkus } from "../utils/product-sku.js";
import { writeAudit } from "../services/audit.service.js";
import { publicProduct } from "../utils/product.js";
import { roundBaseQuantity } from "../utils/units.js";

const router = Router();
const stockQuantity = z.coerce.number().finite().min(0).max(10_000_000).transform(roundBaseQuantity);
const conversionFactor = z.union([
  z.coerce.number().finite().min(0.001).max(1_000_000).transform(roundBaseQuantity),
  z.null(),
]).optional().default(null);
const productFields = z.object({
  sku: z.string().trim().max(40).optional().default("").transform((value) => value.toUpperCase()).refine((value) => !value || value.length >= 2, "Mã sản phẩm phải có ít nhất 2 ký tự."),
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  supplierName: z.string().trim().max(160).optional().nullable().transform((value) => value || "Chưa cập nhật"),
  supplierPhone: z.string().trim().max(30).optional().nullable().transform((value) => value || null),
  listPrice: z.union([z.coerce.number().int().min(1).max(2_000_000_000), z.null()]).optional().default(null),
  purchaseDiscountPercent: z.coerce.number().min(0).max(100).optional().default(0),
  purchasePrice: z.coerce.number().int().min(0).max(2_000_000_000),
  saleDiscountPercent: z.union([z.null(), z.coerce.number().min(0).max(100)]).optional().default(null),
  price: z.coerce.number().int().min(0).max(2_000_000_000),
  stock: stockQuantity,
  unit: z.string().trim().min(1).max(30),
  secondaryUnit: z.string().trim().max(30).optional().nullable().transform((value) => value || null),
  conversionFactor,
  minStock: stockQuantity,
  isForSale: z.boolean().optional(),
});
function validateConversion(value, context) {
  const hasUnit = Boolean(value.secondaryUnit);
  const hasFactor = value.conversionFactor !== null && value.conversionFactor !== undefined;
  if (hasUnit !== hasFactor) context.addIssue({ code: "custom", path: [hasUnit ? "conversionFactor" : "secondaryUnit"], message: "Đơn vị quy đổi và hệ số phải được nhập cùng nhau." });
  if (hasUnit && value.unit && value.secondaryUnit.toLocaleLowerCase("vi") === value.unit.toLocaleLowerCase("vi")) {
    context.addIssue({ code: "custom", path: ["secondaryUnit"], message: "Đơn vị quy đổi phải khác đơn vị chính." });
  }
}
const productSchema = productFields.superRefine(validateConversion);
const productUpdateSchema = productFields.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Không có dữ liệu sản phẩm cần cập nhật.",
);
const productImportSchema = z.object({
  products: z.array(productSchema).min(1).max(5_000),
});
const IMPORT_CHUNK_SIZE = 200;

function productAuditSnapshot(product) {
  return {
    sku: product.sku, name: product.name, category: product.category,
    supplierName: product.supplierName, supplierPhone: product.supplierPhone,
    listPrice: product.listPrice, purchaseDiscountPercent: product.purchaseDiscountPercent,
    purchasePrice: product.purchasePrice, saleDiscountPercent: product.saleDiscountPercent,
    price: product.price, unit: product.unit, minStock: product.minStock,
    secondaryUnit: product.secondaryUnit, conversionFactor: product.conversionFactor,
    isForSale: product.isForSale,
  };
}

router.use(authenticate);

router.get("/", authorizeAnyPermission(PERMISSIONS.POS_USE, PERMISSIONS.INVENTORY_VIEW, PERMISSIONS.REPORTS_VIEW), asyncHandler(async (req, res) => {
  const products = await prisma.product.findMany({
    where: { storeId: req.auth.user.storeId, isActive: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  res.json({ products: products.map(publicProduct) });
}));

router.post("/", authorizePermission(PERMISSIONS.PRODUCTS_MANAGE), asyncHandler(async (req, res) => {
  const input = productSchema.parse(req.body);
  const storeId = req.auth.user.storeId;
  const product = await prisma.$transaction(async (tx) => {
    const [prepared] = await fillMissingProductSkus(tx, storeId, [input]);
    return tx.product.create({ data: { ...prepared, ...calculateProductPricing(prepared), storeId } });
  }, { isolationLevel: "Serializable" });
  await writeAudit(prisma, { user: req.auth.user, action: "PRODUCT_CREATE", entityType: "Product", entityId: product.id, details: { sku: product.sku, name: product.name } });
  res.status(201).json({ product: publicProduct(product) });
}));

router.post("/import", authorizePermission(PERMISSIONS.PRODUCTS_MANAGE), asyncHandler(async (req, res) => {
  const input = productImportSchema.parse(req.body);
  const skus = input.products.map((product) => product.sku).filter(Boolean);
  const duplicateSkus = [...new Set(skus.filter((sku, index) => skus.indexOf(sku) !== index))];
  if (duplicateSkus.length) {
    throw new HttpError(422, `File Excel có mã sản phẩm trùng: ${duplicateSkus.slice(0, 5).join(", ")}.`);
  }

  const storeId = req.auth.user.storeId;
  const existingSkus = new Set();
  const preparedProducts = [];

  // Chia nhỏ để 5.000 dòng không tạo một transaction quá lớn trên Render/Neon Free.
  for (let index = 0; index < input.products.length; index += IMPORT_CHUNK_SIZE) {
    const chunk = input.products.slice(index, index + IMPORT_CHUNK_SIZE);
    const result = await prisma.$transaction(async (tx) => {
      const prepared = await fillMissingProductSkus(tx, storeId, chunk);
      const existing = await tx.product.findMany({ where: { storeId, sku: { in: prepared.map((product) => product.sku) } }, select: { sku: true } });
      const chunkExistingSkus = existing.map((product) => product.sku);
      for (const product of prepared) {
        await tx.product.upsert({
          where: { storeId_sku: { storeId, sku: product.sku } },
          update: { ...product, ...calculateProductPricing(product), isActive: true },
          create: { ...product, ...calculateProductPricing(product), storeId },
        });
      }
      return { prepared, chunkExistingSkus };
    }, { isolationLevel: "Serializable", timeout: 30_000 });
    result.prepared.forEach((product) => preparedProducts.push(product));
    result.chunkExistingSkus.forEach((sku) => existingSkus.add(sku));
  }

  const summary = {
    total: preparedProducts.length,
    created: preparedProducts.filter((product) => !existingSkus.has(product.sku)).length,
    updated: preparedProducts.filter((product) => existingSkus.has(product.sku)).length,
    failed: 0,
  };
  await writeAudit(prisma, { user: req.auth.user, action: "PRODUCT_IMPORT", entityType: "Product", details: summary });
  res.json({ summary });
}));

router.patch("/:id", authorizePermission(PERMISSIONS.PRODUCTS_MANAGE), asyncHandler(async (req, res) => {
  const input = productUpdateSchema.parse(req.body);
  const storeId = req.auth.user.storeId;
  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.product.findFirst({ where: { id: req.params.id, storeId } });
    if (!current) throw new HttpError(404, "Không tìm thấy vật tư.");
    const [prepared] = input.sku === "" ? await fillMissingProductSkus(tx, storeId, [{ ...input }]) : [input];
    const merged = { ...current, ...prepared };
    const conversionIssues = [];
    validateConversion(merged, { addIssue: (issue) => conversionIssues.push(issue) });
    if (conversionIssues.length) throw new HttpError(422, conversionIssues[0].message);
    const pricing = calculateProductPricing({ ...current, ...prepared });
    const product = await tx.product.update({ where: { id: current.id }, data: { ...prepared, ...pricing } });
    return { product, before: productAuditSnapshot(current) };
  }, { isolationLevel: "Serializable" });
  await writeAudit(prisma, { user: req.auth.user, action: "PRODUCT_UPDATE", entityType: "Product", entityId: result.product.id, details: { sku: result.product.sku, name: result.product.name, isForSale: result.product.isForSale, before: result.before, after: productAuditSnapshot(result.product) } });
  res.json({ product: publicProduct(result.product) });
}));

router.post("/:id/restore", authorizePermission(PERMISSIONS.PRODUCTS_MANAGE), asyncHandler(async (req, res) => {
  const current = await prisma.product.findFirst({ where: { id: req.params.id, storeId: req.auth.user.storeId, isActive: false } });
  if (!current) throw new HttpError(404, "Không tìm thấy sản phẩm đã xóa.");
  const product = await prisma.product.update({ where: { id: current.id }, data: { isActive: true } });
  await writeAudit(prisma, { user: req.auth.user, action: "PRODUCT_RESTORE", entityType: "Product", entityId: product.id, details: { sku: product.sku, name: product.name } });
  res.json({ product: publicProduct(product) });
}));

router.delete("/:id", authorizePermission(PERMISSIONS.PRODUCTS_MANAGE), asyncHandler(async (req, res) => {
  const current = await prisma.product.findFirst({
    where: { id: req.params.id, storeId: req.auth.user.storeId, isActive: true },
  });
  if (!current) throw new HttpError(404, "Không tìm thấy vật tư.");

  await prisma.product.update({ where: { id: current.id }, data: { isActive: false } });
  await writeAudit(prisma, { user: req.auth.user, action: "PRODUCT_DELETE", entityType: "Product", entityId: current.id, details: { sku: current.sku, name: current.name } });
  res.status(204).send();
}));

export default router;
