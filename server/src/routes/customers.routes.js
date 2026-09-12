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
const customerSchema = z.object({
  name: z.string().trim().min(2).max(160),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  group: z.string().trim().min(2).max(60).default("Khách lẻ"),
});

router.use(authenticate);

router.get("/", authorizePermission(PERMISSIONS.CUSTOMERS_VIEW), asyncHandler(async (req, res) => {
  const records = await prisma.customer.findMany({ where: { storeId: req.auth.user.storeId, isActive: true }, orderBy: { updatedAt: "desc" } });
  const customers = records.map((item) => ({ ...item, spent: item.totalSpent, orders: item.orderCount }));
  res.json({ customers });
}));

router.post("/", authorizePermission(PERMISSIONS.CUSTOMERS_UPDATE), asyncHandler(async (req, res) => {
  const input = customerSchema.parse(req.body);
  if (input.phone) {
    const duplicate = await prisma.customer.findFirst({ where: { storeId: req.auth.user.storeId, phone: input.phone } });
    if (duplicate?.isActive) throw new HttpError(409, `Số điện thoại đã thuộc khách hàng ${duplicate.name}.`);
    if (duplicate) {
      const customer = await prisma.customer.update({ where: { id: duplicate.id }, data: { ...input, phone: input.phone, isActive: true } });
      await writeAudit(prisma, { user: req.auth.user, action: "CUSTOMER_RESTORE", entityType: "Customer", entityId: customer.id, details: { name: customer.name, phone: customer.phone } });
      return res.status(201).json({ customer: { ...customer, spent: customer.totalSpent, orders: customer.orderCount }, restored: true });
    }
  }
  const customer = await prisma.customer.create({ data: { ...input, phone: input.phone || null, storeId: req.auth.user.storeId } });
  await writeAudit(prisma, { user: req.auth.user, action: "CUSTOMER_CREATE", entityType: "Customer", entityId: customer.id, details: { name: customer.name, phone: customer.phone } });
  res.status(201).json({ customer: { ...customer, spent: 0, orders: 0 } });
}));

router.post("/:id/restore", authorizePermission(PERMISSIONS.CUSTOMERS_UPDATE), asyncHandler(async (req, res) => {
  const current = await prisma.customer.findFirst({ where: { id: req.params.id, storeId: req.auth.user.storeId, isActive: false } });
  if (!current) throw new HttpError(404, "Không tìm thấy khách hàng đã xóa.");
  const customer = await prisma.customer.update({ where: { id: current.id }, data: { isActive: true } });
  await writeAudit(prisma, { user: req.auth.user, action: "CUSTOMER_RESTORE", entityType: "Customer", entityId: customer.id, details: { name: customer.name, phone: customer.phone } });
  res.json({ customer: { ...customer, spent: customer.totalSpent, orders: customer.orderCount } });
}));

router.delete("/:id", authorizePermission(PERMISSIONS.CUSTOMERS_UPDATE), asyncHandler(async (req, res) => {
  const current = await prisma.customer.findFirst({ where: { id: req.params.id, storeId: req.auth.user.storeId, isActive: true } });
  if (!current) throw new HttpError(404, "Không tìm thấy khách hàng.");
  await prisma.customer.update({ where: { id: current.id }, data: { isActive: false } });
  await writeAudit(prisma, { user: req.auth.user, action: "CUSTOMER_DELETE", entityType: "Customer", entityId: current.id, details: { name: current.name, phone: current.phone } });
  res.status(204).send();
}));

router.patch("/:id", authorizePermission(PERMISSIONS.CUSTOMERS_UPDATE), asyncHandler(async (req, res) => {
  const input = customerSchema.partial().parse(req.body);
  const current = await prisma.customer.findFirst({ where: { id: req.params.id, storeId: req.auth.user.storeId } });
  if (!current) throw new HttpError(404, "Không tìm thấy khách hàng.");
  if (input.phone) {
    const duplicate = await prisma.customer.findFirst({ where: { storeId: req.auth.user.storeId, phone: input.phone, id: { not: current.id } } });
    if (duplicate) throw new HttpError(409, `Số điện thoại đã thuộc khách hàng ${duplicate.name}.`);
  }
  const customer = await prisma.customer.update({ where: { id: current.id }, data: { ...input, ...(input.phone !== undefined ? { phone: input.phone || null } : {}) } });
  await writeAudit(prisma, { user: req.auth.user, action: "CUSTOMER_UPDATE", entityType: "Customer", entityId: customer.id, details: { name: customer.name, phone: customer.phone, group: customer.group, before: { name: current.name, phone: current.phone, group: current.group }, after: { name: customer.name, phone: customer.phone, group: customer.group } } });
  res.json({ customer: { ...customer, spent: customer.totalSpent, orders: customer.orderCount } });
}));

export default router;
