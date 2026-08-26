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

const UNDO_ACTIONS = Object.freeze({
  PRODUCT_DELETE: { entityType: "Product", restoreAction: "PRODUCT_RESTORE" },
  CUSTOMER_DELETE: { entityType: "Customer", restoreAction: "CUSTOMER_RESTORE" },
  ORDER_DELETE: { entityType: "Order", restoreAction: "ORDER_RESTORE" },
});

async function withUndoState(logs, storeId) {
  const productIds = logs.filter((log) => log.action === "PRODUCT_DELETE" && log.entityId).map((log) => log.entityId);
  const customerIds = logs.filter((log) => log.action === "CUSTOMER_DELETE" && log.entityId).map((log) => log.entityId);
  const orderCodes = logs.filter((log) => log.action === "ORDER_DELETE" && log.entityId).map((log) => log.entityId);
  const entityIds = [...new Set([...productIds, ...customerIds, ...orderCodes])];
  const [products, customers, orders, latestActions] = await Promise.all([
    productIds.length ? prisma.product.findMany({ where: { storeId, id: { in: productIds } }, select: { id: true, isActive: true } }) : [],
    customerIds.length ? prisma.customer.findMany({ where: { storeId, id: { in: customerIds } }, select: { id: true, isActive: true } }) : [],
    orderCodes.length ? prisma.order.findMany({ where: { storeId, code: { in: orderCodes } }, select: { code: true, isDeleted: true } }) : [],
    entityIds.length ? prisma.auditLog.findMany({
      where: { storeId, entityId: { in: entityIds }, action: { in: ["PRODUCT_DELETE", "PRODUCT_RESTORE", "CUSTOMER_DELETE", "CUSTOMER_RESTORE", "ORDER_DELETE", "ORDER_RESTORE"] } },
      orderBy: { createdAt: "desc" },
      select: { id: true, action: true, entityType: true, entityId: true },
    }) : [],
  ]);
  const productState = new Map(products.map((item) => [item.id, item.isActive]));
  const customerState = new Map(customers.map((item) => [item.id, item.isActive]));
  const orderState = new Map(orders.map((item) => [item.code, !item.isDeleted]));
  const latestByEntity = new Map();
  for (const action of latestActions) {
    const key = `${action.entityType}:${action.entityId}`;
    if (!latestByEntity.has(key)) latestByEntity.set(key, action);
  }
  return logs.map((log) => {
    if (!UNDO_ACTIONS[log.action] || !log.entityId) return { ...log, undoStatus: "UNSUPPORTED" };
    const latest = latestByEntity.get(`${log.entityType}:${log.entityId}`);
    if (latest?.id !== log.id) return { ...log, undoStatus: latest?.action?.endsWith("_RESTORE") ? "RESTORED" : "SUPERSEDED" };
    const state = log.action === "PRODUCT_DELETE" ? productState.get(log.entityId) : log.action === "CUSTOMER_DELETE" ? customerState.get(log.entityId) : orderState.get(log.entityId);
    return { ...log, undoStatus: state === false ? "AVAILABLE" : state === true ? "RESTORED" : "UNAVAILABLE" };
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

router.post("/:id/undo", authenticate, authorizePermission(PERMISSIONS.AUDIT_UNDO), asyncHandler(async (req, res) => {
  const storeId = req.auth.user.storeId;
  const result = await prisma.$transaction(async (tx) => {
    const log = await tx.auditLog.findFirst({ where: { id: req.params.id, storeId } });
    if (!log) throw new HttpError(404, "Không tìm thấy bản ghi nhật ký.");
    const undo = UNDO_ACTIONS[log.action];
    if (!undo || !log.entityId || log.entityType !== undo.entityType) {
      throw new HttpError(422, "Thao tác này không hỗ trợ hoàn tác.");
    }
    const latestAction = await tx.auditLog.findFirst({
      where: { storeId, entityType: log.entityType, entityId: log.entityId, action: { in: [`${log.entityType.toUpperCase()}_DELETE`, `${log.entityType.toUpperCase()}_RESTORE`] } },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (latestAction?.id !== log.id) throw new HttpError(409, "Bản ghi này đã có thao tác mới hơn và không thể hoàn tác lại.");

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
        if (current.customerId) {
          await tx.customer.updateMany({ where: { id: current.customerId, storeId }, data: { totalSpent: { increment: current.total }, orderCount: { increment: 1 } } });
        }
      }
      await tx.order.update({ where: { id: current.id }, data: { isDeleted: false } });
      await writeAudit(tx, { user: req.auth.user, action: undo.restoreAction, entityType: "Order", entityId: current.code, details: { customer: current.customerName, total: current.total, sourceAuditLogId: log.id } });
      return { entityType: "Order", id: current.code, name: current.code };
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
