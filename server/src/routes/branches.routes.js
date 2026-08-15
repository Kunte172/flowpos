import { Router } from "express";
import { z } from "zod";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";
import { HttpError } from "../utils/http-error.js";

const router = Router();
const branchSchema = z.object({
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().min(3).max(240),
});

router.use(authenticate, authorizePermission(PERMISSIONS.BRANCHES_MANAGE));

router.get("/", asyncHandler(async (req, res) => {
  const branches = await prisma.branch.findMany({ where: { storeId: req.auth.user.storeId }, orderBy: { createdAt: "asc" } });
  res.json({ branches });
}));

router.post("/", asyncHandler(async (req, res) => {
  const input = branchSchema.parse(req.body);
  const branch = await prisma.branch.create({ data: { ...input, storeId: req.auth.user.storeId } });
  res.status(201).json({ branch });
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  const input = branchSchema.partial().extend({ isActive: z.boolean().optional() }).parse(req.body);
  const current = await prisma.branch.findFirst({ where: { id: req.params.id, storeId: req.auth.user.storeId } });
  if (!current) throw new HttpError(404, "Không tìm thấy chi nhánh.");
  const branch = await prisma.branch.update({ where: { id: current.id }, data: input });
  res.json({ branch });
}));

export default router;
