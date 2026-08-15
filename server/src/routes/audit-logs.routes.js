import { Router } from "express";
import { z } from "zod";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";

const router = Router();
const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(100).default(30),
});

router.get("/", authenticate, authorizePermission(PERMISSIONS.AUDIT_VIEW), asyncHandler(async (req, res) => {
  const { page, pageSize } = querySchema.parse(req.query);
  const where = { storeId: req.auth.user.storeId };
  const [logs, total] = await prisma.$transaction([
    prisma.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.auditLog.count({ where }),
  ]);
  res.json({ logs, pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } });
}));

export default router;
