import { Router } from "express";
import { z } from "zod";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";
import { HttpError } from "../utils/http-error.js";
import { writeAudit } from "../services/audit.service.js";

const router = Router();
const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(100).default(30),
});
const bulkDeleteSchema = z.object({ ids: z.array(z.string().min(1)).min(1).max(100) });

const UNDO_ACTIONS = Object.freeze({
  PRODUCT_CREATE: { entityType: "Product", restoreAction: "PRODUCT_CREATE_UNDO" },
  PRODUCT_UPDATE: { entityType: "Product", restoreAction: "PRODUCT_UPDATE_UNDO" },
  PRODUCT_DELETE: { entityType: "Product", restoreAction: "PRODUCT_RESTORE" },
  CUSTOMER_CREATE: { entityType: "Customer", restoreAction: "CUSTOMER_CREATE_UNDO" },
  CUSTOMER_UPDATE: { entityType: "Customer", restoreAction: "CUSTOMER_UPDATE_UNDO" },
  CUSTOMER_DELETE: { entityType: "Customer", restoreAction: "CUSTOMER_RESTORE" },
  ORDER_DELETE: { entityType: "Order", restoreAction: "ORDER_RESTORE" },
});

const PRODUCT_RESTORE_FIELDS = [
  "sku", "name", "category", "supplierName", "supplierPhone", "listPrice",
  "purchaseDiscountPercent", "purchasePrice", "saleDiscountPercent", "price",
  "unit", "minStock", "isForSale",
];

function pick(source, fields) {
  return Object.fromEntries(fields.filter((field) => source?.[field] !== undefined).map((field) => [field, source[field]]));
}

async function withUndoState(logs, storeId) {
  const supported = logs.filter((log) => UNDO_ACTIONS[log.action] && log.entityId);
  if (!supported.length) return logs.map((log) => ({ ...log, undoStatus: "UNSUPPORTED" }));

  const productIds = [...new Set(supported.filter((log) => log.entityType === "Product").map((log) => log.entityId))];
  const customerIds = [...new Set(supported.filter((log) => log.entityType === "Customer").map((log) => log.entityId))];
  const orderCodes = [...new Set(supported.filter((log) => log.entityType === "Order").map((log) => log.entityId))];
  const pairs = supported.map((log) => ({ entityType: log.entityType, entityId: log.entityId }));
  const [products, customers, orders, actions] = await Promise.all([
    productIds.length ? prisma.product.findMany({ where: { storeId, id: { in: productIds } }, select: { id: true, isActive: true } }) : [],
    customerIds.length ? prisma.customer.findMany({ where: { storeId, id: { in: customerIds } }, select: { id: true, isActive: true } }) : [],
    orderCodes.length ? prisma.order.findMany({ where: { storeId, code: { in: orderCodes } }, select: { code: true, isDeleted: true } }) : [],
    prisma.auditLog.findMany({ where: { storeId, OR: pairs }, orderBy: { createdAt: "desc" }, select: { id: true, action: true, entityType: true, entityId: true, details: true } }),
  ]);
  const productState = new Map(products.map((item) => [item.id, item.isActive]));
  const customerState = new Map(customers.map((item) => [item.id, item.isActive]));
  const orderState = new Map(orders.map((item) => [item.code, item.isDeleted]));
  const latestByEntity = new Map();
  for (const action of actions) {
    const key = `${action.entityType}:${action.entityId}`;
    if (!latestByEntity.has(key)) latestByEntity.set(key, action);
  }

  return logs.map((log) => {
    if (!UNDO_ACTIONS[log.action] || !log.entityId) return { ...log, undoStatus: "UNSUPPORTED" };
    const latest = latestByEntity.get(`${log.entityType}:${log.entityId}`);
    if (latest?.id !== log.id) return { ...log, undoStatus: latest?.details?.sourceAuditLogId === log.id ? "RESTORED" : "SUPERSEDED" };
    const state = log.entityType === "Product"
      ? productState.get(log.entityId)
      : log.entityType === "Customer"
        ? customerState.get(log.entityId)
        : orderState.get(log.entityId);
    if (log.action === "ORDER_DELETE") return { ...log, undoStatus: state === true ? "AVAILABLE" : state === false ? "RESTORED" : "UNAVAILABLE" };
    if (log.action === "PRODUCT_DELETE" || log.action === "CUSTOMER_DELETE") return { ...log, undoStatus: state === false ? "AVAILABLE" : state === true ? "RESTORED" : "UNAVAILABLE" };
    return { ...log, undoStatus: state === true ? "AVAILABLE" : state === false ? "RESTORED" : "UNAVAILABLE" };
  });
}

router.get("/", authenticate, authorizePermission(PERMISSIONS.AUDIT_VIEW), asyncHandler(async (req, res) => {
  const { page, pageSize } = querySchema.parse(req.query);
  const where = { storeId: req.auth.user.storeId };
  const [logs, total] = await prisma.$transaction([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.auditLog.count({ where }),
  ]);
  res.json({ logs: await withUndoState(logs, req.auth.user.storeId), pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } });
}));

router.post("/bulk-delete", authenticate, authorizePermission(PERMISSIONS.AUDIT_DELETE), asyncHandler(async (req, res) => {
  const { ids } = bulkDeleteSchema.parse(req.body);
  const storeId = req.auth.user.storeId;
  const deleted = await prisma.$transaction(async (tx) => {
    const result = await tx.auditLog.deleteMany({ where: { storeId, id: { in: [...new Set(ids)] } } });
    await writeAudit(tx, { user: req.auth.user, action: "AUDIT_BULK_DELETE", entityType: "AuditLog", details: { deleted: result.count } });
    return result.count;
  });
  res.json({ deleted });
}));

router.post("/:id/undo", authenticate, authorizePermission(PERMISSIONS.AUDIT_UNDO), asyncHandler(async (req, res) => {
  const storeId = req.auth.user.storeId;
  const result = await prisma.$transaction(async (tx) => {
    const log = await tx.auditLog.findFirst({ where: { id: req.params.id, storeId } });
    if (!log) throw new HttpError(404, "Không tìm thấy bản ghi nhật ký.");
    const undo = UNDO_ACTIONS[log.action];
    if (!undo || !log.entityId || log.entityType !== undo.entityType) throw new HttpError(422, "Thao tác này không hỗ trợ hoàn tác.");
    const latestAction = await tx.auditLog.findFirst({ where: { storeId, entityType: log.entityType, entityId: log.entityId }, orderBy: { createdAt: "desc" }, select: { id: true } });
    if (latestAction?.id !== log.id) throw new HttpError(409, "Bản ghi này đã có thao tác mới hơn và không thể hoàn tác lại.");

    if (log.action === "PRODUCT_CREATE") {
      const current = await tx.product.findFirst({ where: { id: log.entityId, storeId, isActive: true } });
      if (!current) throw new HttpError(409, "Sản phẩm đã được hoàn tác hoặc không còn tồn tại.");
      const [orders, movements] = await Promise.all([tx.orderItem.count({ where: { productId: current.id } }), tx.stockMovement.count({ where: { productId: current.id } })]);
      if (orders || movements) throw new HttpError(409, "Sản phẩm đã phát sinh giao dịch nên không thể hoàn tác thao tác tạo.");
      await tx.product.update({ where: { id: current.id }, data: { isActive: false } });
      await writeAudit(tx, { user: req.auth.user, action: undo.restoreAction, entityType: "Product", entityId: current.id, details: { name: current.name, sku: current.sku, sourceAuditLogId: log.id } });
      return { entityType: "Product", id: current.id, name: current.name };
    }

    if (log.action === "PRODUCT_UPDATE") {
      const before = log.details?.before;
      if (!before) throw new HttpError(422, "Nhật ký cũ không có dữ liệu trước khi sửa.");
      const current = await tx.product.findFirst({ where: { id: log.entityId, storeId, isActive: true } });
      if (!current) throw new HttpError(404, "Sản phẩm không còn hoạt động.");
      if (before.sku && before.sku !== current.sku) {
        const duplicate = await tx.product.findUnique({ where: { storeId_sku: { storeId, sku: before.sku } } });
        if (duplicate && duplicate.id !== current.id) throw new HttpError(409, `Mã ${before.sku} hiện đã thuộc sản phẩm khác.`);
      }
      const restored = await tx.product.update({ where: { id: current.id }, data: pick(before, PRODUCT_RESTORE_FIELDS) });
      await writeAudit(tx, { user: req.auth.user, action: undo.restoreAction, entityType: "Product", entityId: current.id, details: { name: restored.name, sku: restored.sku, sourceAuditLogId: log.id } });
      return { entityType: "Product", id: restored.id, name: restored.name };
    }

    if (log.action === "PRODUCT_DELETE") {
      const current = await tx.product.findFirst({ where: { id: log.entityId, storeId } });
      if (!current) throw new HttpError(404, "Sản phẩm đã không còn tồn tại.");
      const update = await tx.product.updateMany({ where: { id: current.id, storeId, isActive: false }, data: { isActive: true } });
      if (!update.count) throw new HttpError(409, "Sản phẩm này đã được hoàn tác trước đó.");
      await writeAudit(tx, { user: req.auth.user, action: undo.restoreAction, entityType: "Product", entityId: current.id, details: { name: current.name, sku: current.sku, sourceAuditLogId: log.id } });
      return { entityType: "Product", id: current.id, name: current.name };
    }

    if (log.action === "ORDER_DELETE") {
      const current = await tx.order.findFirst({ where: { code: log.entityId, storeId, isDeleted: true }, include: { items: true } });
      if (!current) throw new HttpError(409, "Hóa đơn đã được hoàn tác hoặc không còn tồn tại.");
      if (current.status !== "Đã hủy") {
        for (const item of current.items) {
          const updated = await tx.product.updateMany({ where: { id: item.productId, storeId, isActive: true, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
          if (updated.count !== 1) throw new HttpError(409, `Không đủ tồn kho để khôi phục hóa đơn ${current.code}.`);
        }
        if (current.customerId) await tx.customer.updateMany({ where: { id: current.customerId, storeId }, data: { totalSpent: { increment: current.total }, orderCount: { increment: 1 } } });
      }
      await tx.order.update({ where: { id: current.id }, data: { isDeleted: false } });
      await writeAudit(tx, { user: req.auth.user, action: undo.restoreAction, entityType: "Order", entityId: current.code, details: { customer: current.customerName, total: current.total, sourceAuditLogId: log.id } });
      return { entityType: "Order", id: current.code, name: current.code };
    }

    if (log.action === "CUSTOMER_CREATE") {
      const current = await tx.customer.findFirst({ where: { id: log.entityId, storeId, isActive: true } });
      if (!current) throw new HttpError(409, "Khách hàng đã được hoàn tác hoặc không còn tồn tại.");
      if (await tx.order.count({ where: { customerId: current.id } })) throw new HttpError(409, "Khách hàng đã phát sinh hóa đơn nên không thể hoàn tác thao tác tạo.");
      await tx.customer.update({ where: { id: current.id }, data: { isActive: false } });
      await writeAudit(tx, { user: req.auth.user, action: undo.restoreAction, entityType: "Customer", entityId: current.id, details: { name: current.name, phone: current.phone, sourceAuditLogId: log.id } });
      return { entityType: "Customer", id: current.id, name: current.name };
    }

    if (log.action === "CUSTOMER_UPDATE") {
      const before = log.details?.before;
      if (!before) throw new HttpError(422, "Nhật ký cũ không có dữ liệu trước khi sửa.");
      const current = await tx.customer.findFirst({ where: { id: log.entityId, storeId, isActive: true } });
      if (!current) throw new HttpError(404, "Khách hàng không còn hoạt động.");
      if (before.phone && before.phone !== current.phone) {
        const duplicate = await tx.customer.findFirst({ where: { storeId, phone: before.phone, id: { not: current.id } } });
        if (duplicate) throw new HttpError(409, `Số điện thoại ${before.phone} hiện đã thuộc khách hàng khác.`);
      }
      const restored = await tx.customer.update({ where: { id: current.id }, data: pick(before, ["name", "phone", "group"]) });
      await writeAudit(tx, { user: req.auth.user, action: undo.restoreAction, entityType: "Customer", entityId: current.id, details: { name: restored.name, phone: restored.phone, sourceAuditLogId: log.id } });
      return { entityType: "Customer", id: restored.id, name: restored.name };
    }

    const current = await tx.customer.findFirst({ where: { id: log.entityId, storeId } });
    if (!current) throw new HttpError(404, "Khách hàng đã không còn tồn tại.");
    const update = await tx.customer.updateMany({ where: { id: current.id, storeId, isActive: false }, data: { isActive: true } });
    if (!update.count) throw new HttpError(409, "Khách hàng này đã được hoàn tác trước đó.");
    await writeAudit(tx, { user: req.auth.user, action: undo.restoreAction, entityType: "Customer", entityId: current.id, details: { name: current.name, phone: current.phone, sourceAuditLogId: log.id } });
    return { entityType: "Customer", id: current.id, name: current.name };
  });

  res.json({ restored: result });
}));

export default router;
