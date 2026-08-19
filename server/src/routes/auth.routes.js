import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { createSession } from "../services/session.service.js";
import { bootstrapStore } from "../services/store-bootstrap.service.js";
import { writeAudit } from "../services/audit.service.js";
import { HttpError } from "../utils/http-error.js";
import { clearRefreshCookie, hashToken, REFRESH_COOKIE, refreshCookieOptions } from "../utils/tokens.js";
import { publicUser } from "../utils/user.js";

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false, message: { message: "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau." } });

const password = z.string().min(8, "Mật khẩu phải có ít nhất 8 ký tự").max(72, "Mật khẩu tối đa 72 ký tự");
const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  storeName: z.string().trim().min(2).max(120),
  email: z.email().transform((value) => value.trim().toLowerCase()),
  password,
});
const loginSchema = z.object({
  email: z.email().transform((value) => value.trim().toLowerCase()),
  password,
});

async function publicRegistrationEnabled() {
  if (env.ALLOW_PUBLIC_REGISTRATION) return true;
  return (await prisma.user.count()) === 0;
}

router.get("/registration-status", asyncHandler(async (_req, res) => {
  res.json({ enabled: await publicRegistrationEnabled() });
}));

router.post("/register", authLimiter, asyncHandler(async (req, res) => {
  if (!(await publicRegistrationEnabled())) {
    throw new HttpError(403, "Đăng ký Chủ cửa hàng đã được khóa. Hãy đăng nhập hoặc nhờ Chủ cửa hàng tạo tài khoản nhân viên.");
  }
  const input = registerSchema.parse(req.body);
  const existing = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existing) throw new HttpError(409, "Email này đã được đăng ký.");

  const passwordHash = await bcrypt.hash(input.password, 12);
  const result = await prisma.$transaction(async (tx) => {
    // Khóa đăng ký OWNER trên toàn database để hai yêu cầu đồng thời không thể tạo hai cửa hàng đầu tiên.
    // PostgreSQL trả về kiểu `void`; Prisma không thể deserialize trực tiếp kiểu này.
    // Ép sang text để vẫn giữ advisory lock trong suốt transaction đăng ký OWNER.
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(15005001)::text AS "lock"`;
    if (!env.ALLOW_PUBLIC_REGISTRATION && await tx.user.count() > 0) {
      throw new HttpError(403, "Đăng ký Chủ cửa hàng đã được khóa. Hãy đăng nhập hoặc nhờ Chủ cửa hàng tạo tài khoản nhân viên.");
    }
    const store = await tx.store.create({ data: { name: input.storeName } });
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
        storeName: input.storeName,
        storeId: store.id,
        role: "OWNER",
      },
    });
    await bootstrapStore(store.id, tx);
    await writeAudit(tx, { user, action: "OWNER_REGISTER", entityType: "User", entityId: user.id, details: { email: user.email, storeName: store.name } });
    const tokens = await createSession(user, req, tx);
    return { user, ...tokens };
  });

  res.cookie(REFRESH_COOKIE, result.refreshToken, refreshCookieOptions());
  res.status(201).json({ user: publicUser(result.user), accessToken: result.accessToken });
}));

router.post("/login", authLimiter, asyncHandler(async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const validPassword = user ? await bcrypt.compare(input.password, user.passwordHash) : false;

  if (!user || !validPassword) throw new HttpError(401, "Email hoặc mật khẩu không đúng.");
  if (!user.isActive) throw new HttpError(403, "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.");

  const tokens = await createSession(user, req);
  res.cookie(REFRESH_COOKIE, tokens.refreshToken, refreshCookieOptions());
  res.json({ user: publicUser(user), accessToken: tokens.accessToken });
}));

router.post("/refresh", authLimiter, asyncHandler(async (req, res) => {
  const currentToken = req.cookies[REFRESH_COOKIE];
  if (!currentToken) throw new HttpError(401, "Không tìm thấy phiên đăng nhập.");

  const currentSession = await prisma.authSession.findUnique({
    where: { refreshTokenHash: hashToken(currentToken) },
    include: { user: true },
  });

  if (!currentSession) {
    clearRefreshCookie(res);
    throw new HttpError(401, "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }

  if (currentSession.revokedAt) {
    await prisma.authSession.updateMany({ where: { userId: currentSession.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    clearRefreshCookie(res);
    throw new HttpError(401, "Phát hiện phiên đăng nhập đã được sử dụng lại. Tất cả thiết bị đã được đăng xuất.");
  }

  if (currentSession.expiresAt <= new Date() || !currentSession.user.isActive) {
    await prisma.authSession.update({ where: { id: currentSession.id }, data: { revokedAt: new Date() } });
    clearRefreshCookie(res);
    throw new HttpError(401, "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }

  const tokens = await prisma.$transaction(async (tx) => {
    await tx.authSession.update({ where: { id: currentSession.id }, data: { revokedAt: new Date() } });
    return createSession(currentSession.user, req, tx);
  });

  res.cookie(REFRESH_COOKIE, tokens.refreshToken, refreshCookieOptions());
  res.json({ user: publicUser(currentSession.user), accessToken: tokens.accessToken });
}));

router.get("/me", authenticate, (req, res) => {
  res.json({ user: publicUser(req.auth.user) });
});

router.post("/logout", asyncHandler(async (req, res) => {
  const refreshToken = req.cookies[REFRESH_COOKIE];
  if (refreshToken) {
    await prisma.authSession.updateMany({ where: { refreshTokenHash: hashToken(refreshToken), revokedAt: null }, data: { revokedAt: new Date() } });
  }
  clearRefreshCookie(res);
  res.status(204).send();
}));

router.post("/logout-all", authenticate, asyncHandler(async (req, res) => {
  await prisma.authSession.updateMany({ where: { userId: req.auth.user.id, revokedAt: null }, data: { revokedAt: new Date() } });
  clearRefreshCookie(res);
  res.status(204).send();
}));

export default router;
