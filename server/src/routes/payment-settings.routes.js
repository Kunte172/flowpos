import { Router } from "express";
import { z } from "zod";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeAnyPermission, authorizePermission } from "../middleware/authorize.js";
import { HttpError } from "../utils/http-error.js";
import { writeAudit } from "../services/audit.service.js";

const router = Router();
let bankCache = { expiresAt: 0, banks: [] };

const settingsSchema = z.object({
  bankId: z.string().trim().min(2).max(20),
  bankName: z.string().trim().min(2).max(160).optional(),
  accountNo: z.string().trim().min(1).max(19).regex(/^[a-zA-Z0-9]+$/, "Số tài khoản chỉ gồm chữ và số."),
  accountName: z.string().trim().min(2).max(100),
  template: z.enum(["compact2", "compact", "qr_only", "print"]).default("compact2"),
});

function publicSettings(store) {
  return {
    bankId: store.vietQrBankId || "",
    bankName: store.vietQrBankName?.trim() || "Eximbank",
    accountNo: store.vietQrAccountNo || "",
    accountName: store.vietQrAccountName || "",
    template: store.vietQrTemplate || "compact2",
    configured: Boolean(store.vietQrBankId && store.vietQrAccountNo && store.vietQrAccountName),
  };
}

router.use(authenticate);

router.get("/", authorizeAnyPermission(PERMISSIONS.POS_USE, PERMISSIONS.ORDERS_VIEW, PERMISSIONS.INVOICES_VIEW), asyncHandler(async (req, res) => {
  const store = await prisma.store.findUnique({ where: { id: req.auth.user.storeId } });
  if (!store) throw new HttpError(404, "Không tìm thấy cửa hàng.");
  res.json({ settings: publicSettings(store) });
}));

router.get("/banks", authorizePermission(PERMISSIONS.PAYMENT_SETTINGS_MANAGE), asyncHandler(async (_req, res) => {
  if (bankCache.expiresAt > Date.now() && bankCache.banks.length) return res.json({ banks: bankCache.banks });
  const response = await fetch("https://api.vietqr.io/v2/banks", { signal: AbortSignal.timeout(8_000) });
  if (!response.ok) throw new HttpError(502, "Không tải được danh sách ngân hàng từ VietQR.");
  const data = await response.json();
  const banks = Array.isArray(data.data) ? data.data
    .filter((bank) => bank.bin && bank.transferSupported !== 0)
    .map((bank) => ({ bin: String(bank.bin), code: bank.code, shortName: bank.shortName, name: bank.name, logo: bank.logo }))
    .sort((a, b) => a.shortName.localeCompare(b.shortName, "vi")) : [];
  bankCache = { banks, expiresAt: Date.now() + 24 * 60 * 60 * 1_000 };
  res.json({ banks });
}));

router.patch("/", authorizePermission(PERMISSIONS.PAYMENT_SETTINGS_MANAGE), asyncHandler(async (req, res) => {
  const input = settingsSchema.parse(req.body);
  const current = await prisma.store.findUnique({ where: { id: req.auth.user.storeId } });
  if (!current) throw new HttpError(404, "Không tìm thấy cửa hàng.");
  const store = await prisma.store.update({
    where: { id: req.auth.user.storeId },
    data: {
      vietQrBankId: input.bankId,
      vietQrBankName: input.bankName || current.vietQrBankName || "Eximbank",
      vietQrAccountNo: input.accountNo,
      vietQrAccountName: input.accountName.toUpperCase(),
      vietQrTemplate: input.template,
    },
  });
  await writeAudit(prisma, { user: req.auth.user, action: "VIETQR_UPDATE", entityType: "Store", entityId: store.id, details: { bankId: input.bankId, bankName: input.bankName || current.vietQrBankName || "Eximbank", accountNoLast4: input.accountNo.slice(-4), template: input.template } });
  res.json({ settings: publicSettings(store) });
}));

export default router;
