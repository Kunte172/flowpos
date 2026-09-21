import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";
import { HttpError } from "../utils/http-error.js";
import { publicOrder } from "../utils/order.js";
import { calculateAdjustedOrderLine, calculateOrderTotals } from "../utils/discounts.js";
import { searchRelevance } from "../utils/search.js";
import { writeAudit } from "../services/audit.service.js";
import { resolveSaleUnit, roundSaleQuantity } from "../utils/units.js";

const router = Router();
const statuses = ["Đã hoàn thành", "Đã trả hàng"];
const checkoutSchema = z.object({
  requestKey: z.string().trim().min(16).max(100),
  customerId: z.string().trim().min(1).optional().nullable(),
  customer: z.string().trim().max(160).optional().default("Khách lẻ"),
  customerPhone: z.string().trim().max(30).optional().nullable(),
  channel: z.string().trim().min(2).max(60).default("Tại quầy"),
  payment: z.enum(["QR ngân hàng", "Tiền mặt"]),
  discountType: z.enum(["NONE", "PERCENT", "AMOUNT"]).optional().default("NONE"),
  discountValue: z.coerce.number().int().min(0).max(2_000_000_000).optional().default(0),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.coerce.number().finite().min(0.001).max(100_000).transform(roundSaleQuantity),
    unit: z.string().trim().min(1).max(30).optional(),
    unitPrice: z.coerce.number().int().min(0).max(2_000_000_000).optional(),
    priceReference: z.enum(["SALE_PRICE", "LIST_PRICE"]).optional().default("SALE_PRICE"),
    discountType: z.enum(["NONE", "PERCENT", "AMOUNT"]).optional().default("NONE"),
    discountValue: z.coerce.number().int().min(0).max(2_000_000_000).optional().default(0),
  })).min(1).max(200),
});
const eInvoiceDraftSchema = z.object({
  buyerName: z.string().trim().min(2).max(160),
  buyerTaxCode: z.string().trim().max(30).optional().default(""),
  buyerAddress: z.string().trim().max(300).optional().default(""),
  buyerEmail: z.union([z.email(), z.literal("")]).optional().default(""),
});
const orderSearchSchema = z.object({
  search: z.string().trim().max(160).optional().default(""),
});

function createOrderCode() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `HD-${date}-${crypto.randomInt(100000, 999999)}`;
}

router.use(authenticate);

router.get("/", authorizePermission(PERMISSIONS.ORDERS_VIEW), asyncHandler(async (req, res) => {
  const { search } = orderSearchSchema.parse(req.query);
  const orders = await prisma.order.findMany({
    where: { storeId: req.auth.user.storeId, isDeleted: false },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: search ? 5_000 : 500,
  });
  const publicOrders = orders.map(publicOrder);
  const ranked = search ? publicOrders
    .map((order) => ({ order, score: searchRelevance({ primary: order.customer, code: order.id, fields: [order.payment, order.status] }, search) }))
    .filter(({ score }) => score >= 0)
    .sort((a, b) => b.score - a.score || new Date(b.order.createdAt) - new Date(a.order.createdAt))
    .map(({ order }) => order) : publicOrders;
  res.json({ orders: ranked, searchLimitReached: Boolean(search && orders.length === 5_000) });
}));

router.post("/", authorizePermission(PERMISSIONS.POS_USE), asyncHandler(async (req, res) => {
  const input = checkoutSchema.parse(req.body);
  const storeId = req.auth.user.storeId;
  const previous = await prisma.order.findFirst({ where: { storeId, requestKey: input.requestKey }, include: { items: true } });
  if (previous) return res.json({ order: publicOrder(previous), repeated: true });
  const productIds = [...new Set(input.items.map((item) => item.productId))];

  let order;
  try {
    order = await prisma.$transaction(async (tx) => {
    const products = await tx.product.findMany({
      where: { id: { in: productIds }, storeId, isActive: true, isForSale: true },
    });
    if (products.length !== productIds.length) throw new HttpError(409, "Một hoặc nhiều sản phẩm đã ngừng kinh doanh hoặc không còn tồn tại.");

    const productMap = new Map(products.map((product) => [product.id, product]));
    const lines = input.items.map((item) => {
      const product = productMap.get(item.productId);
      let selected;
      try {
        selected = resolveSaleUnit(product, item.unit, item.quantity);
      } catch (error) {
        throw new HttpError(422, error.message);
      }
      if (Number(product.stock) + 0.0000001 < selected.baseQuantity) {
        throw new HttpError(409, `${product.name} chỉ còn ${selected.availableQuantity} ${selected.unit}.`);
      }
      const pricing = calculateAdjustedOrderLine({ ...product, price: selected.price, listPrice: selected.listPrice }, item);
      return {
        product,
        unit: selected.unit,
        quantity: selected.quantity,
        baseQuantity: selected.baseQuantity,
        conversionFactor: selected.conversionFactor,
        purchasePrice: selected.purchasePrice,
        ...pricing,
      };
    });
    const { subtotal, itemDiscountAmount, orderDiscountAmount: discountAmount, total } = calculateOrderTotals(lines, input.discountType, input.discountValue);

    for (const line of lines) {
      const updated = await tx.product.updateMany({
        where: { id: line.product.id, storeId, stock: { gte: line.baseQuantity } },
        data: { stock: { decrement: line.baseQuantity } },
      });
      if (updated.count !== 1) throw new HttpError(409, `Tồn kho ${line.product.name} vừa thay đổi. Vui lòng thử lại.`);
    }

    let customerName = input.customer || "Khách lẻ";
    let customer = null;
    if (input.customerId) {
      customer = await tx.customer.findFirst({ where: { id: input.customerId, storeId, isActive: true } });
      if (!customer) throw new HttpError(404, "Khách hàng đã chọn không còn tồn tại.");
      customerName = customer.name;
      customer = await tx.customer.update({ where: { id: customer.id }, data: { totalSpent: { increment: total }, orderCount: { increment: 1 } } });
    } else if (input.customerPhone) {
      customer = await tx.customer.findFirst({ where: { storeId, phone: input.customerPhone } });
      customer = customer
        ? await tx.customer.update({ where: { id: customer.id }, data: { name: customerName, isActive: true, totalSpent: { increment: total }, orderCount: { increment: 1 } } })
        : await tx.customer.create({ data: { storeId, name: customerName, phone: input.customerPhone, totalSpent: total, orderCount: 1 } });
    } else if (customerName !== "Khách lẻ") {
      customer = await tx.customer.findFirst({ where: { storeId, name: customerName, isActive: true }, orderBy: { updatedAt: "desc" } });
      customer = customer
        ? await tx.customer.update({ where: { id: customer.id }, data: { totalSpent: { increment: total }, orderCount: { increment: 1 } } })
        : await tx.customer.create({ data: { storeId, name: customerName, totalSpent: total, orderCount: 1 } });
    }

    const createdOrder = await tx.order.create({
      data: {
        code: createOrderCode(),
        storeId,
        requestKey: input.requestKey,
        customerId: customer?.id,
        customerName,
        subtotal,
        discountType: input.discountType,
        discountValue: input.discountType === "NONE" ? 0 : input.discountValue,
        discountAmount,
        itemDiscountAmount,
        total,
        channel: input.channel,
        payment: input.payment,
        status: "Đã hoàn thành",
        createdById: req.auth.user.id,
        items: {
          create: lines.map((line) => ({
            productId: line.product.id,
            productName: line.product.name,
            unit: line.unit,
            conversionFactor: line.conversionFactor,
            purchasePrice: line.purchasePrice,
            price: line.price,
            quantity: line.quantity,
            baseQuantity: line.baseQuantity,
            grossSubtotal: line.grossSubtotal,
            discountType: line.discountType,
            discountValue: line.discountValue,
            discountAmount: line.discountAmount,
            subtotal: line.subtotal,
          })),
        },
      },
      include: { items: true },
    });
    await writeAudit(tx, { user: req.auth.user, action: "ORDER_CREATE", entityType: "Order", entityId: createdOrder.code, details: { total, customerName, payment: input.payment, items: lines.length, quantity: lines.reduce((sum, line) => sum + line.baseQuantity, 0), itemDiscountAmount, orderDiscountAmount: discountAmount } });
    return createdOrder;
    }, { isolationLevel: "Serializable" });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const repeated = await prisma.order.findFirst({ where: { storeId, requestKey: input.requestKey }, include: { items: true } });
      if (repeated) return res.json({ order: publicOrder(repeated), repeated: true });
    }
    throw error;
  }

  res.status(201).json({ order: publicOrder(order), repeated: false });
}));

router.patch("/:code/status", authorizePermission(PERMISSIONS.ORDERS_UPDATE), asyncHandler(async (req, res) => {
  const { status } = z.object({ status: z.enum(statuses) }).parse(req.body);
  const order = await prisma.$transaction(async (tx) => {
    const current = await tx.order.findFirst({
      where: { code: req.params.code, storeId: req.auth.user.storeId, isDeleted: false },
      include: { items: true },
    });
    if (!current) throw new HttpError(404, "Không tìm thấy hóa đơn.");
    if (current.status === status) return current;

    const returning = status === "Đã trả hàng";
    if (returning) {
      for (const item of current.items) {
        const result = await tx.product.updateMany({
          where: { id: item.productId, storeId: req.auth.user.storeId },
          data: { stock: { increment: item.baseQuantity } },
        });
        if (result.count !== 1) throw new HttpError(409, `Không tìm thấy sản phẩm ${item.productName} để hoàn trả tồn kho.`);
      }
    } else {
      for (const item of current.items) {
        const result = await tx.product.updateMany({
          where: { id: item.productId, storeId: req.auth.user.storeId, stock: { gte: item.baseQuantity } },
          data: { stock: { decrement: item.baseQuantity } },
        });
        if (result.count !== 1) throw new HttpError(409, `Không đủ tồn kho để chuyển lại hóa đơn ${current.code} sang đã hoàn thành.`);
      }
    }

    if (current.customerId) {
      const customer = await tx.customer.findUnique({ where: { id: current.customerId } });
      if (customer) {
        await tx.customer.update({
          where: { id: customer.id },
          data: returning
            ? { totalSpent: Math.max(0, customer.totalSpent - current.total), orderCount: Math.max(0, customer.orderCount - 1) }
            : { totalSpent: { increment: current.total }, orderCount: { increment: 1 } },
        });
      }
    }
    const updatedOrder = await tx.order.update({ where: { id: current.id }, data: { status }, include: { items: true } });
    await writeAudit(tx, { user: req.auth.user, action: "ORDER_STATUS_UPDATE", entityType: "Order", entityId: current.code, details: { from: current.status, to: status, stockAdjusted: true, revenueAdjusted: true } });
    return updatedOrder;
  }, { isolationLevel: "Serializable" });

  res.json({ order: publicOrder(order) });
}));

router.patch("/:code/e-invoice-draft", authorizePermission(PERMISSIONS.E_INVOICE_MANAGE), asyncHandler(async (req, res) => {
  const input = eInvoiceDraftSchema.parse(req.body);
  const current = await prisma.order.findFirst({ where: { code: req.params.code, storeId: req.auth.user.storeId, isDeleted: false }, include: { items: true } });
  if (!current) throw new HttpError(404, "Không tìm thấy hóa đơn.");
  if (current.status === "Đã trả hàng") throw new HttpError(409, "Không thể tạo dữ liệu hóa đơn điện tử cho đơn đã trả hàng.");
  const order = await prisma.order.update({
    where: { id: current.id },
    data: {
      eInvoiceStatus: "DRAFT",
      eInvoiceBuyerName: input.buyerName,
      eInvoiceBuyerTaxCode: input.buyerTaxCode || null,
      eInvoiceBuyerAddress: input.buyerAddress || null,
      eInvoiceBuyerEmail: input.buyerEmail || null,
    },
    include: { items: true },
  });
  await writeAudit(prisma, { user: req.auth.user, action: "E_INVOICE_DRAFT_SAVE", entityType: "Order", entityId: current.code, details: { hasTaxCode: Boolean(input.buyerTaxCode), hasEmail: Boolean(input.buyerEmail) } });
  res.json({ order: publicOrder(order) });
}));

router.get("/:code/e-invoice-payload", authorizePermission(PERMISSIONS.E_INVOICE_MANAGE), asyncHandler(async (req, res) => {
  const order = await prisma.order.findFirst({
    where: { code: req.params.code, storeId: req.auth.user.storeId, isDeleted: false },
    include: { items: true, store: { select: { name: true } } },
  });
  if (!order) throw new HttpError(404, "Không tìm thấy hóa đơn.");
  if (order.eInvoiceStatus === "NONE") throw new HttpError(409, "Hãy lưu bản nháp hóa đơn điện tử trước khi xuất tệp.");
  res.json({
    documentType: "FLOWPOS_EINVOICE_DRAFT_V1",
    legalStatus: "DRAFT_NOT_ISSUED",
    exportedAt: new Date().toISOString(),
    seller: { name: order.store.name },
    buyer: {
      name: order.eInvoiceBuyerName,
      taxCode: order.eInvoiceBuyerTaxCode,
      address: order.eInvoiceBuyerAddress,
      email: order.eInvoiceBuyerEmail,
    },
    invoice: publicOrder(order),
    warning: "Tệp dữ liệu nội bộ, chưa phải hóa đơn điện tử hợp pháp và chưa được gửi cơ quan thuế.",
  });
}));

router.delete("/:code", authorizePermission(PERMISSIONS.ORDERS_DELETE), asyncHandler(async (req, res) => {
  await prisma.$transaction(async (tx) => {
    const current = await tx.order.findFirst({
      where: { code: req.params.code, storeId: req.auth.user.storeId, isDeleted: false },
      include: { items: true },
    });
    if (!current) throw new HttpError(404, "Không tìm thấy hóa đơn.");

    if (current.customerId && current.status === "Đã hoàn thành") {
      const customer = await tx.customer.findUnique({ where: { id: current.customerId } });
      if (customer) {
        await tx.customer.update({
          where: { id: customer.id },
          data: {
            totalSpent: Math.max(0, customer.totalSpent - current.total),
            orderCount: Math.max(0, customer.orderCount - 1),
          },
        });
      }
    }

    await tx.order.delete({ where: { id: current.id } });
    await writeAudit(tx, { user: req.auth.user, action: "ORDER_DELETE", entityType: "Order", entityId: current.code, details: { customer: current.customerName, total: current.total, status: current.status, items: current.items.length, stockRestored: false, permanent: true } });
  }, { isolationLevel: "Serializable" });

  res.status(204).send();
}));

export default router;
