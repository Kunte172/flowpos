import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";
import { HttpError } from "../utils/http-error.js";
import { publicUser } from "../utils/user.js";
import { writeAudit } from "../services/audit.service.js";

const router = Router();
const staffRole = z.enum(["ADMIN", "MANAGER", "CASHIER", "WAREHOUSE", "ACCOUNTANT"]);
const password = z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự").max(72);

const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.email().transform((value) => value.trim().toLowerCase()),
  password,
  role: staffRole,
});

const updateUserSchema = z.object({
  role: staffRole.optional(),
  isActive: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, "Không có dữ liệu cần cập nhật");

router.use(authenticate, authorizePermission(PERMISSIONS.USERS_MANAGE));

router.get("/", asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    where: { storeId: req.auth.user.storeId },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });
  res.json({ users: users.map(publicUser) });
}));

router.post("/", asyncHandler(async (req, res) => {
  const input = createUserSchema.parse(req.body);
  if (req.auth.user.role !== "OWNER" && input.role === "ADMIN") {
    throw new HttpError(403, "Chỉ Chủ cửa hàng được tạo tài khoản Quản trị viên.");
  }
  const existing = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existing) throw new HttpError(409, "Email này đã được sử dụng.");

  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash: await bcrypt.hash(input.password, 12),
      fullName: input.fullName,
      role: input.role,
      storeId: req.auth.user.storeId,
      storeName: req.auth.user.storeName,
    },
  });
  await writeAudit(prisma, { user: req.auth.user, action: "USER_CREATE", entityType: "User", entityId: user.id, details: { email: user.email, role: user.role } });

  res.status(201).json({ user: publicUser(user) });
}));

router.patch("/:id", asyncHandler(async (req, res) => {
  const input = updateUserSchema.parse(req.body);
  if (req.params.id === req.auth.user.id) {
    throw new HttpError(400, "Bạn không thể tự đổi vai trò hoặc khóa tài khoản của mình.");
  }

  const target = await prisma.user.findFirst({
    where: { id: req.params.id, storeId: req.auth.user.storeId },
  });
  if (!target) throw new HttpError(404, "Không tìm thấy người dùng.");
  if (target.role === "OWNER") throw new HttpError(403, "Không thể thay đổi tài khoản chủ cửa hàng.");
  if (req.auth.user.role === "ADMIN" && (target.role === "ADMIN" || input.role === "ADMIN")) {
    throw new HttpError(403, "Quản trị viên không thể thay đổi tài khoản Quản trị viên khác.");
  }

  const user = await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({ where: { id: target.id }, data: input });
    if (input.isActive === false) {
      await tx.authSession.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await writeAudit(tx, { user: req.auth.user, action: "USER_UPDATE", entityType: "User", entityId: updated.id, details: input });
    return updated;
  });

  res.json({ user: publicUser(user) });
}));

router.patch("/:id/password", asyncHandler(async (req, res) => {
  const input = z.object({ password }).parse(req.body);
  const target = await prisma.user.findFirst({
    where: { id: req.params.id, storeId: req.auth.user.storeId },
  });
  if (!target) throw new HttpError(404, "Không tìm thấy người dùng.");
  if (target.role === "OWNER" && target.id !== req.auth.user.id) {
    throw new HttpError(403, "Không thể đổi mật khẩu của chủ cửa hàng khác.");
  }
  if (req.auth.user.role === "ADMIN" && target.role === "ADMIN" && target.id !== req.auth.user.id) {
    throw new HttpError(403, "Quản trị viên không thể đổi mật khẩu của Quản trị viên khác.");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: target.id },
      data: { passwordHash: await bcrypt.hash(input.password, 12) },
    }),
    prisma.authSession.updateMany({
      where: { userId: target.id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  await writeAudit(prisma, { user: req.auth.user, action: "USER_PASSWORD_RESET", entityType: "User", entityId: target.id, details: { email: target.email } });

  res.status(204).send();
}));

export default router;
