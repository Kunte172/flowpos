import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";
import { HttpError } from "../utils/http-error.js";
import { calculateProductPricing } from "../utils/pricing.js";
import { fillMissingProductSkus } from "../utils/product-sku.js";
import { writeAudit } from "../services/audit.service.js";
import { publicProduct } from "../utils/product.js";
import { roundBaseQuantity } from "../utils/units.js";

const router = Router();

const stockQuantity = z.coerce.number().finite().min(0).max(10_000_000).transform(roundBaseQuantity);
const receiptQuantity = z.coerce.number().finite().min(0.001).max(1_000_000).transform(roundBaseQuantity);
const receiptItemSchema = z.object({
  productId: z.string().trim().optional().nullable(),
  sku: z.string().trim().max(40).optional().default("").transform((value) => value.toUpperCase()).refine((value) => !value || value.length >= 2, "Mã sản phẩm phải có ít nhất 2 ký tự."),
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80),
  unit: z.string().trim().min(1).max(30),
  secondaryUnit: z.string().trim().max(30).optional().nullable().transform((value) => value || null),
  conversionFactor: z.union([z.coerce.number().finite().min(0.001).max(1_000_000).transform(roundBaseQuantity), z.null()]).optional().default(null),
  supplierName: z.string().trim().max(160).optional().nullable().transform((value) => value || "Chưa cập nhật"),
  supplierPhone: z.string().trim().max(30).optional().nullable().transform((value) => value || null),
  listPrice: z.union([z.coerce.number().int().min(1).max(2_000_000_000), z.null()]).optional().default(null),
  purchaseDiscountPercent: z.coerce.number().min(0).max(100).optional().default(0),
  purchasePrice: z.coerce.number().int().min(0).max(2_000_000_000),
  saleDiscountPercent: z.union([z.null(), z.coerce.number().min(0).max(100)]).optional().default(null),
  price: z.coerce.number().int().min(0).max(2_000_000_000),
  minStock: stockQuantity,
  quantity: receiptQuantity,
}).superRefine((value, context) => {
  const hasUnit = Boolean(value.secondaryUnit);
  const hasFactor = value.conversionFactor !== null;
  if (hasUnit !== hasFactor) context.addIssue({ code: "custom", path: [hasUnit ? "conversionFactor" : "secondaryUnit"], message: "Đơn vị quy đổi và hệ số phải được nhập cùng nhau." });
  if (hasUnit && value.secondaryUnit.toLocaleLowerCase("vi") === value.unit.toLocaleLowerCase("vi")) context.addIssue({ code: "custom", path: ["secondaryUnit"], message: "Đơn vị quy đổi phải khác đơn vị chính." });
});

const receiptSchema = z.object({
  requestKey: z.string().trim().min(16).max(100),
  note: z.string().trim().max(500).optional().nullable().transform((value) => value || null),
  items: z.array(receiptItemSchema).min(1).max(200),
}).superRefine((value, context) => {
  const skus = value.items.map((item) => item.sku).filter(Boolean);
  const duplicate = skus.find((sku, index) => skus.indexOf(sku) !== index);
  if (duplicate) context.addIssue({ code: "custom", path: ["items"], message: `Mã ${duplicate} bị lặp trong lần nhập kho.` });
});

router.post("/", authenticate, authorizePermission(PERMISSIONS.INVENTORY_UPDATE), asyncHandler(async (req, res) => {
  const input = receiptSchema.parse(req.body);
  const storeId = req.auth.user.storeId;
  const previous = await prisma.stockReceipt.findUnique({ where: { storeId_requestKey: { storeId, requestKey: input.requestKey } } });
  if (previous) {
    return res.json({
      products: [],
      summary: { total: previous.totalItems, created: previous.createdProducts, updated: previous.updatedProducts },
      repeated: true,
    });
  }

  let result;
  try {
    result = await prisma.$transaction(async (tx) => {
    const preparedItems = await fillMissingProductSkus(tx, storeId, input.items);
    const receipt = await tx.stockReceipt.create({
      data: {
        storeId,
        requestKey: input.requestKey,
        note: input.note,
        totalItems: input.items.length,
        createdById: req.auth.user.id,
      },
    });
    const products = [];
    let created = 0;
    let updated = 0;

    for (const item of preparedItems) {
      const pricing = calculateProductPricing(item);
      const current = item.productId
        ? await tx.product.findFirst({ where: { id: item.productId, storeId } })
        : await tx.product.findUnique({ where: { storeId_sku: { storeId, sku: item.sku } } });

      if (item.productId && !current) throw new HttpError(404, `Không tìm thấy sản phẩm ${item.sku}.`);

      let product;
      if (current) {
        product = await tx.product.update({
          where: { id: current.id },
          data: current.isActive ? {
            stock: { increment: item.quantity },
            supplierName: item.supplierName,
            supplierPhone: item.supplierPhone,
            ...pricing,
          } : {
            sku: item.sku,
            name: item.name,
            category: item.category,
            unit: item.unit,
            secondaryUnit: item.secondaryUnit,
            conversionFactor: item.conversionFactor,
            supplierName: item.supplierName,
            supplierPhone: item.supplierPhone,
            ...pricing,
            minStock: item.minStock,
            stock: item.quantity,
            isActive: true,
          },
        });
        updated += 1;
      } else {
        product = await tx.product.create({
          data: {
            storeId,
            sku: item.sku,
            name: item.name,
            category: item.category,
            unit: item.unit,
            secondaryUnit: item.secondaryUnit,
            conversionFactor: item.conversionFactor,
            supplierName: item.supplierName,
            supplierPhone: item.supplierPhone,
            ...pricing,
            minStock: item.minStock,
            stock: item.quantity,
          },
        });
        created += 1;
      }

      await tx.stockMovement.create({
        data: {
          storeId,
          productId: product.id,
          type: "IN",
          quantity: item.quantity,
          unitPrice: pricing.purchasePrice,
          supplierName: item.supplierName,
          supplierPhone: item.supplierPhone,
          note: input.note,
          createdById: req.auth.user.id,
        },
      });
      products.push(product);
    }

    await tx.stockReceipt.update({
      where: { id: receipt.id },
      data: { createdProducts: created, updatedProducts: updated },
    });
    await writeAudit(tx, {
      user: req.auth.user,
      action: "STOCK_RECEIVE",
      entityType: "StockReceipt",
      entityId: receipt.id,
      details: { total: input.items.length, quantity: roundBaseQuantity(input.items.reduce((sum, item) => sum + item.quantity, 0)), created, updated },
    });

    return { products: products.map(publicProduct), summary: { total: input.items.length, created, updated } };
    }, { isolationLevel: "Serializable", timeout: 30_000 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const repeated = await prisma.stockReceipt.findUnique({ where: { storeId_requestKey: { storeId, requestKey: input.requestKey } } });
      if (repeated) {
        return res.json({
          products: [],
          summary: { total: repeated.totalItems, created: repeated.createdProducts, updated: repeated.updatedProducts },
          repeated: true,
        });
      }
    }
    throw error;
  }

  res.status(201).json({ ...result, repeated: false });
}));

export default router;
