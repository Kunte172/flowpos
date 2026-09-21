import { Router } from "express";
import { z } from "zod";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";
import { bootstrapStore } from "../services/store-bootstrap.service.js";
import { calculateProductPricing } from "../utils/pricing.js";
import { fillMissingProductSkus } from "../utils/product-sku.js";
import { writeAudit } from "../services/audit.service.js";
import { roundBaseQuantity, roundSaleQuantity } from "../utils/units.js";

const router = Router();

const legacyId = z.union([z.string(), z.number()]).optional();
const legacyProductSchema = z.object({
  id: legacyId,
  sku: z.string().trim().max(40).default(""),
  name: z.string().trim().min(1).max(160),
  category: z.string().trim().min(1).max(80).default("Chưa phân loại"),
  supplierName: z.string().trim().min(1).max(160).default("Chưa cập nhật"),
  supplierPhone: z.string().trim().max(30).optional().nullable(),
  listPrice: z.coerce.number().int().min(1).max(2_000_000_000).optional().nullable(),
  purchaseDiscountPercent: z.coerce.number().min(0).max(100).default(0),
  purchasePrice: z.coerce.number().int().min(0).max(2_000_000_000).default(0),
  saleDiscountPercent: z.coerce.number().min(0).max(100).default(0),
  price: z.coerce.number().int().min(0).max(2_000_000_000),
  stock: z.coerce.number().finite().min(0).max(10_000_000).transform(roundBaseQuantity).default(0),
  unit: z.string().trim().min(1).max(30).default("Cái"),
  secondaryUnit: z.string().trim().max(30).optional().nullable(),
  conversionFactor: z.coerce.number().finite().min(0.001).max(1_000_000).transform(roundBaseQuantity).optional().nullable(),
  minStock: z.coerce.number().finite().min(0).max(10_000_000).transform(roundBaseQuantity).default(0),
});
const legacyCustomerSchema = z.object({
  id: legacyId,
  name: z.string().trim().min(1).max(160),
  phone: z.string().trim().max(30).optional().nullable(),
  group: z.string().trim().min(1).max(60).default("Khách lẻ"),
  spent: z.coerce.number().int().min(0).max(2_000_000_000).optional(),
  totalSpent: z.coerce.number().int().min(0).max(2_000_000_000).optional(),
  orders: z.coerce.number().int().min(0).max(10_000_000).optional(),
  orderCount: z.coerce.number().int().min(0).max(10_000_000).optional(),
});
const legacyOrderItemSchema = z.object({
  id: legacyId,
  productId: legacyId,
  name: z.string().trim().max(160).optional(),
  productName: z.string().trim().max(160).optional(),
  price: z.coerce.number().int().min(0).max(2_000_000_000).default(0),
  quantity: z.coerce.number().finite().min(0.001).max(100_000).transform(roundSaleQuantity),
  unit: z.string().trim().max(30).optional(),
});
const legacyOrderSchema = z.object({
  id: legacyId,
  code: z.string().trim().min(1).max(100).optional(),
  customer: z.string().trim().max(160).optional(),
  customerName: z.string().trim().max(160).optional(),
  total: z.coerce.number().int().min(0).max(2_000_000_000),
  channel: z.string().trim().max(60).optional(),
  payment: z.string().trim().max(60).optional(),
  status: z.string().trim().max(40).optional(),
  createdAt: z.string().optional(),
  items: z.array(legacyOrderItemSchema).max(200).optional().default([]),
});
const importSchema = z.object({
  sourcePrefix: z.string().trim().max(200).optional(),
  products: z.array(legacyProductSchema).max(2_000).optional().default([]),
  customers: z.array(legacyCustomerSchema).max(5_000).optional().default([]),
  orders: z.array(legacyOrderSchema).max(10_000).optional().default([]),
}).refine((input) => input.products.length + input.customers.length + input.orders.length > 0, {
  message: "Không tìm thấy dữ liệu localStorage để nhập.",
});

function legacyOrderCode(order, index) {
  return String(order.code || order.id || `LOCAL-${Date.now()}-${index + 1}`).slice(0, 100);
}

function legacyCreatedAt(value) {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function normalizeLegacyOrderStatus(status) {
  return ["Đã hủy", "Đã trả hàng"].includes(status) ? "Đã trả hàng" : "Đã hoàn thành";
}

router.post("/seed", authenticate, authorizePermission(PERMISSIONS.USERS_MANAGE), asyncHandler(async (req, res) => {
  await bootstrapStore(req.auth.user.storeId, prisma);
  res.status(204).send();
}));

router.get("/export-backup", authenticate, authorizePermission(PERMISSIONS.USERS_MANAGE), asyncHandler(async (req, res) => {
  const storeId = req.auth.user.storeId;
  const [store, users, products, customers, orders, stockMovements, stockReceipts, auditLogs] = await Promise.all([
    prisma.store.findUnique({
      where: { id: storeId },
      select: { name: true, vietQrBankId: true, vietQrAccountNo: true, vietQrAccountName: true, vietQrTemplate: true, createdAt: true, updatedAt: true },
    }),
    prisma.user.findMany({ where: { storeId }, select: { email: true, fullName: true, role: true, isActive: true, createdAt: true, updatedAt: true } }),
    prisma.product.findMany({ where: { storeId }, orderBy: { createdAt: "asc" } }),
    prisma.customer.findMany({ where: { storeId }, orderBy: { createdAt: "asc" } }),
    prisma.order.findMany({ where: { storeId }, include: { items: true }, orderBy: { createdAt: "asc" } }),
    prisma.stockMovement.findMany({ where: { storeId }, orderBy: { createdAt: "asc" } }),
    prisma.stockReceipt.findMany({ where: { storeId }, orderBy: { createdAt: "asc" } }),
    prisma.auditLog.findMany({ where: { storeId }, orderBy: { createdAt: "asc" } }),
  ]);

  await writeAudit(prisma, { user: req.auth.user, action: "BACKUP_EXPORT", entityType: "Store", entityId: storeId });

  res.setHeader("Content-Disposition", `attachment; filename="flowpos-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json({
    version: 2,
    exportedAt: new Date().toISOString(),
    store,
    users,
    products,
    customers,
    orders,
    stockMovements,
    stockReceipts,
    auditLogs,
  });
}));

router.post("/import-local-storage", authenticate, authorizePermission(PERMISSIONS.USERS_MANAGE), asyncHandler(async (req, res) => {
  const input = importSchema.parse(req.body);
  const storeId = req.auth.user.storeId;
  const summary = await prisma.$transaction(async (tx) => {
    const result = {
      products: { created: 0, updated: 0 },
      customers: { created: 0, updated: 0 },
      orders: { created: 0, skipped: 0 },
      orderItemsSkipped: 0,
    };
    const productIds = new Map();
    const productsByName = new Map();
    const purchasePriceByProductId = new Map();
    const preparedProducts = await fillMissingProductSkus(tx, storeId, input.products);

    for (const item of preparedProducts) {
      const existing = await tx.product.findUnique({ where: { storeId_sku: { storeId, sku: item.sku } } });
      const data = {
        name: item.name,
        category: item.category,
        supplierName: item.supplierName,
        supplierPhone: item.supplierPhone || null,
        ...calculateProductPricing(item),
        stock: item.stock,
        unit: item.unit,
        secondaryUnit: item.secondaryUnit || null,
        conversionFactor: item.conversionFactor || null,
        minStock: item.minStock,
        isActive: true,
      };
      const product = existing
        ? await tx.product.update({ where: { id: existing.id }, data })
        : await tx.product.create({ data: { ...data, sku: item.sku, storeId } });
      result.products[existing ? "updated" : "created"] += 1;
      if (item.id !== undefined) productIds.set(String(item.id), product.id);
      productIds.set(item.sku, product.id);
      productsByName.set(item.name.toLocaleLowerCase("vi"), product.id);
      purchasePriceByProductId.set(product.id, product.purchasePrice);
    }

    const customerIds = new Map();
    for (const item of input.customers) {
      const existing = item.phone
        ? await tx.customer.findFirst({ where: { storeId, phone: item.phone } })
        : await tx.customer.findFirst({ where: { storeId, name: item.name }, orderBy: { updatedAt: "desc" } });
      const data = {
        phone: item.phone || null,
        group: item.group,
        totalSpent: item.totalSpent ?? item.spent ?? 0,
        orderCount: item.orderCount ?? item.orders ?? 0,
        isActive: true,
      };
      const customer = existing
        ? await tx.customer.update({ where: { id: existing.id }, data })
        : await tx.customer.create({ data: { ...data, name: item.name, storeId } });
      result.customers[existing ? "updated" : "created"] += 1;
      customerIds.set(item.name.toLocaleLowerCase("vi"), customer.id);
    }

    for (let index = 0; index < input.orders.length; index += 1) {
      const item = input.orders[index];
      const code = legacyOrderCode(item, index);
      const existing = await tx.order.findUnique({ where: { storeId_code: { storeId, code } } });
      if (existing) {
        result.orders.skipped += 1;
        continue;
      }

      const customerName = item.customerName || item.customer || "Khách lẻ";
      const customerId = customerIds.get(customerName.toLocaleLowerCase("vi"))
        || (await tx.customer.findFirst({ where: { storeId, name: customerName }, orderBy: { updatedAt: "desc" } }))?.id
        || null;
      const orderItems = [];
      for (const line of item.items) {
        const oldId = line.productId ?? line.id;
        const name = line.productName || line.name || "Vật tư cũ";
        const productId = (oldId !== undefined ? productIds.get(String(oldId)) : null)
          || productsByName.get(name.toLocaleLowerCase("vi"));
        if (!productId) {
          result.orderItemsSkipped += 1;
          continue;
        }
        orderItems.push({
          productId,
          productName: name,
          unit: line.unit || "",
          conversionFactor: 1,
          purchasePrice: purchasePriceByProductId.get(productId) || 0,
          price: line.price,
          quantity: line.quantity,
          baseQuantity: line.quantity,
          grossSubtotal: Math.round(line.price * line.quantity),
          subtotal: Math.round(line.price * line.quantity),
        });
      }

      await tx.order.create({
        data: {
          code,
          storeId,
          customerId,
          customerName,
          subtotal: item.total,
          total: item.total,
          channel: item.channel || "Dữ liệu cũ",
          payment: item.payment || "Dữ liệu cũ",
          status: normalizeLegacyOrderStatus(item.status),
          createdById: req.auth.user.id,
          createdAt: legacyCreatedAt(item.createdAt),
          ...(orderItems.length ? { items: { create: orderItems } } : {}),
        },
      });
      result.orders.created += 1;
    }
    await writeAudit(tx, { user: req.auth.user, action: "LEGACY_IMPORT", entityType: "Store", entityId: storeId, details: result });
    return result;
  }, { isolationLevel: "Serializable", timeout: 60_000 });

  res.json({ sourcePrefix: input.sourcePrefix || null, summary });
}));

export default router;
