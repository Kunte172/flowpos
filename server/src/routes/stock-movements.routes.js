import { Router } from "express";
import { z } from "zod";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";
import { HttpError } from "../utils/http-error.js";

const router = Router();

const movementSchema = z.object({
  productId: z.string().trim().min(1),
  type: z.enum(["IN", "OUT"]),
  quantity: z.coerce.number().int().min(1).max(1_000_000),
  unitPrice: z.coerce.number().int().min(0).max(2_000_000_000).optional().default(0),
  supplierName: z.string().trim().max(160).optional().nullable().transform((value) => value || null),
  supplierPhone: z.string().trim().max(30).optional().nullable().transform((value) => value || null),
  note: z.string().trim().max(500).optional().nullable().transform((value) => value || null),
}).superRefine((value, context) => {
  if (value.type === "IN" && (!value.supplierName || value.supplierName.length < 2)) {
    context.addIssue({ code: "custom", path: ["supplierName"], message: "Nhập kho cần có tên nhà phân phối." });
  }
});

const movementInclude = {
  product: { select: { id: true, sku: true, name: true, unit: true } },
  createdBy: { select: { id: true, fullName: true } },
};

router.use(authenticate);

router.get("/", authorizePermission(PERMISSIONS.INVENTORY_VIEW), asyncHandler(async (req, res) => {
  const take = z.coerce.number().int().min(1).max(200).catch(100).parse(req.query.take);
  const movements = await prisma.stockMovement.findMany({
    where: { storeId: req.auth.user.storeId },
    include: movementInclude,
    orderBy: { createdAt: "desc" },
    take,
  });
  res.json({ movements });
}));

router.post("/", authorizePermission(PERMISSIONS.INVENTORY_UPDATE), asyncHandler(async (req, res) => {
  const input = movementSchema.parse(req.body);
  const storeId = req.auth.user.storeId;

  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.product.findFirst({
      where: { id: input.productId, storeId, isActive: true },
    });
    if (!current) throw new HttpError(404, "Không tìm thấy vật tư.");

    let product;
    if (input.type === "OUT") {
      const changed = await tx.product.updateMany({
        where: { id: current.id, storeId, isActive: true, stock: { gte: input.quantity } },
        data: { stock: { decrement: input.quantity } },
      });
      if (changed.count !== 1) throw new HttpError(409, `Tồn kho chỉ còn ${current.stock} ${current.unit}.`);
      product = await tx.product.findUnique({ where: { id: current.id } });
    } else {
      product = await tx.product.update({
        where: { id: current.id },
        data: {
          stock: { increment: input.quantity },
          purchasePrice: input.unitPrice,
          supplierName: input.supplierName,
          supplierPhone: input.supplierPhone,
        },
      });
    }

    const movement = await tx.stockMovement.create({
      data: {
        storeId,
        productId: current.id,
        type: input.type,
        quantity: input.quantity,
        unitPrice: input.type === "IN" ? input.unitPrice : current.purchasePrice,
        supplierName: input.type === "IN" ? input.supplierName : current.supplierName,
        supplierPhone: input.type === "IN" ? input.supplierPhone : current.supplierPhone,
        note: input.note,
        createdById: req.auth.user.id,
      },
      include: movementInclude,
    });

    return { product, movement };
  }, { isolationLevel: "Serializable" });

  res.status(201).json(result);
}));

export default router;
