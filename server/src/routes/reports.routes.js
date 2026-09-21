import { Router } from "express";
import { z } from "zod";
import { PERMISSIONS, roleHasPermission } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";
import { buildInventoryVelocity } from "../utils/inventory-velocity.js";

const router = Router();
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1_000;
const DAY_MS = 24 * 60 * 60 * 1_000;
const customReportSchema = z.object({
  days: z.coerce.number().int().min(1).max(366).default(30),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.enum(["COMPLETED", "RETURNED", "ALL"]).optional().default("COMPLETED"),
  payment: z.string().trim().max(60).optional().default("ALL"),
  customer: z.string().trim().max(160).optional().default(""),
}).superRefine((value, context) => {
  if (Boolean(value.from) !== Boolean(value.to)) context.addIssue({ code: "custom", path: [value.from ? "to" : "from"], message: "Hãy chọn đủ ngày bắt đầu và ngày kết thúc." });
  if (value.from && value.to && value.from > value.to) context.addIssue({ code: "custom", path: ["to"], message: "Ngày kết thúc phải từ ngày bắt đầu trở đi." });
  if (value.from && value.to) {
    const rangeDays = Math.floor((Date.parse(`${value.to}T00:00:00Z`) - Date.parse(`${value.from}T00:00:00Z`)) / DAY_MS) + 1;
    if (rangeDays > 366) context.addIssue({ code: "custom", path: ["to"], message: "Khoảng báo cáo tối đa là 366 ngày." });
  }
});
const inventoryVelocitySchema = z.object({
  days: z.coerce.number().int().refine((value) => [7, 30, 90].includes(value), "Khoảng phân tích chỉ hỗ trợ 7, 30 hoặc 90 ngày.").default(30),
});

function shiftedDate(value) {
  return new Date(new Date(value).getTime() + BANGKOK_OFFSET_MS);
}

function dayKey(value) {
  return shiftedDate(value).toISOString().slice(0, 10);
}

function monthKey(value) {
  return dayKey(value).slice(0, 7);
}

function emptyPoint(key) {
  return { key, revenue: 0, cost: 0, profit: 0, orders: 0, margin: 0 };
}

function periodKeys(count, type, now = new Date()) {
  const shiftedNow = shiftedDate(now);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(shiftedNow);
    if (type === "day") date.setUTCDate(date.getUTCDate() - (count - index - 1));
    else {
      date.setUTCDate(1);
      date.setUTCMonth(date.getUTCMonth() - (count - index - 1));
    }
    return date.toISOString().slice(0, type === "day" ? 10 : 7);
  });
}

export function buildProfitReport(orders, now = new Date()) {
  const daily = periodKeys(30, "day", now).map(emptyPoint);
  const monthly = periodKeys(12, "month", now).map(emptyPoint);
  const dailyMap = new Map(daily.map((point) => [point.key, point]));
  const monthlyMap = new Map(monthly.map((point) => [point.key, point]));
  let missingCostLines = 0;
  const missingCostItems = [];

  for (const order of orders) {
    const cost = order.items.reduce((sum, item) => {
      if (item.purchasePrice === 0 && item.subtotal > 0) {
        missingCostLines += 1;
        missingCostItems.push({
          orderId: order.code || "",
          customer: order.customerName || "Khách lẻ",
          productId: item.productId || "",
          productName: item.productName || "Sản phẩm chưa xác định",
          quantity: Number(item.quantity),
          revenue: item.subtotal,
          createdAt: order.createdAt,
        });
      }
      return sum + Math.round(item.purchasePrice * Number(item.quantity));
    }, 0);
    const values = { revenue: order.total, cost, profit: order.total - cost };
    for (const point of [dailyMap.get(dayKey(order.createdAt)), monthlyMap.get(monthKey(order.createdAt))]) {
      if (!point) continue;
      point.revenue += values.revenue;
      point.cost += values.cost;
      point.profit += values.profit;
      point.orders += 1;
    }
  }

  for (const point of [...daily, ...monthly]) {
    point.margin = point.revenue > 0 ? Number(((point.profit / point.revenue) * 100).toFixed(1)) : 0;
  }

  return {
    today: daily.at(-1),
    thisMonth: monthly.at(-1),
    daily,
    monthly,
    missingCostLines,
    missingCostItems: missingCostItems
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 500),
    missingCostTruncated: missingCostItems.length > 500,
  };
}

router.get("/profit", authenticate, authorizePermission(PERMISSIONS.PROFIT_VIEW), asyncHandler(async (req, res) => {
  const start = new Date();
  start.setUTCMonth(start.getUTCMonth() - 12);
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);

  const orders = await prisma.order.findMany({
    where: {
      storeId: req.auth.user.storeId,
      isDeleted: false,
      status: "Đã hoàn thành",
      createdAt: { gte: start },
    },
    select: {
      code: true,
      customerName: true,
      total: true,
      createdAt: true,
      items: { select: { productId: true, productName: true, purchasePrice: true, quantity: true, subtotal: true } },
    },
  });

  res.json({ profit: buildProfitReport(orders) });
}));

router.get("/inventory-velocity", authenticate, authorizePermission(PERMISSIONS.REPORTS_VIEW), asyncHandler(async (req, res) => {
  const { days } = inventoryVelocitySchema.parse(req.query);
  const storeId = req.auth.user.storeId;
  const now = new Date();
  const shiftedToday = shiftedDate(now);
  shiftedToday.setUTCHours(0, 0, 0, 0);
  const start = new Date(shiftedToday.getTime() - BANGKOK_OFFSET_MS - ((days - 1) * DAY_MS));

  const [store, products, orderResults, inboundResults, latestInboundResults] = await Promise.all([
    prisma.store.findUnique({ where: { id: storeId }, select: { createdAt: true } }),
    prisma.product.findMany({
      where: { storeId, isActive: true },
      select: { id: true, sku: true, name: true, category: true, unit: true, stock: true, minStock: true, createdAt: true },
      orderBy: { name: "asc" },
    }),
    prisma.order.findMany({
      where: { storeId, isDeleted: false, status: "Đã hoàn thành", createdAt: { gte: start } },
      select: { id: true, code: true, createdAt: true, items: { select: { productId: true, quantity: true, baseQuantity: true, subtotal: true } } },
      orderBy: { createdAt: "desc" },
      take: 50_001,
    }),
    prisma.stockMovement.groupBy({
      by: ["productId"],
      where: { storeId, type: "IN", createdAt: { gte: start } },
      _sum: { quantity: true },
      _max: { createdAt: true },
    }),
    prisma.stockMovement.groupBy({
      by: ["productId"],
      where: { storeId, type: "IN" },
      _max: { createdAt: true },
    }),
  ]);

  const truncated = orderResults.length > 50_000;
  const analysis = buildInventoryVelocity({
    products,
    orders: orderResults.slice(0, 50_000),
    inbound: inboundResults.map((item) => ({
      productId: item.productId,
      quantity: item._sum.quantity || 0,
      lastInboundAt: item._max.createdAt,
    })),
    latestInbound: latestInboundResults.map((item) => ({ productId: item.productId, lastInboundAt: item._max.createdAt })),
    requestedDays: days,
    storeCreatedAt: store?.createdAt || now,
    now,
    truncated,
  });

  res.json({ analysis });
}));

router.get("/custom", authenticate, authorizePermission(PERMISSIONS.REPORTS_VIEW), asyncHandler(async (req, res) => {
  const input = customReportSchema.parse(req.query);
  let start;
  let end;
  let days = input.days;
  if (input.from && input.to) {
    start = new Date(`${input.from}T00:00:00+07:00`);
    end = new Date(new Date(`${input.to}T00:00:00+07:00`).getTime() + DAY_MS);
    days = Math.floor((end.getTime() - start.getTime()) / DAY_MS);
  } else {
    const shiftedToday = shiftedDate(new Date());
    shiftedToday.setUTCHours(0, 0, 0, 0);
    start = new Date(shiftedToday.getTime() - BANGKOK_OFFSET_MS - ((input.days - 1) * DAY_MS));
    end = new Date(shiftedToday.getTime() - BANGKOK_OFFSET_MS + DAY_MS);
  }
  const statusFilter = input.status === "ALL"
    ? {}
    : { status: input.status === "RETURNED" ? "Đã trả hàng" : "Đã hoàn thành" };

  const orders = await prisma.order.findMany({
    where: {
      storeId: req.auth.user.storeId,
      isDeleted: false,
      createdAt: { gte: start, lt: end },
      ...statusFilter,
      ...(input.payment !== "ALL" ? { payment: input.payment } : {}),
      ...(input.customer ? { customerName: { contains: input.customer, mode: "insensitive" } } : {}),
    },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 10_000,
  });

  const includeProfit = roleHasPermission(req.auth.user.role, PERMISSIONS.PROFIT_VIEW);
  const completedOrders = orders.filter((order) => order.status === "Đã hoàn thành");
  const returnedOrders = orders.filter((order) => order.status === "Đã trả hàng");
  const revenue = completedOrders.reduce((sum, order) => sum + order.total, 0);
  const cost = includeProfit
    ? completedOrders.reduce((sum, order) => sum + order.items.reduce((lineSum, item) => lineSum + Math.round(item.purchasePrice * Number(item.quantity)), 0), 0)
    : null;
  const products = new Map();
  for (const order of completedOrders) {
    for (const item of order.items) {
      const current = products.get(item.productId) || { productId: item.productId, name: item.productName, quantity: 0, revenue: 0 };
      current.quantity += Number(item.baseQuantity ?? item.quantity);
      current.revenue += item.subtotal;
      products.set(item.productId, current);
    }
  }

  res.json({
    report: {
      filters: { ...input, days, from: dayKey(start), to: dayKey(new Date(end.getTime() - 1)) },
      range: { from: start.toISOString(), to: new Date(end.getTime() - 1).toISOString() },
      generatedAt: new Date().toISOString(),
      truncated: orders.length === 10_000,
      summary: {
        orders: orders.length,
        completedOrders: completedOrders.length,
        returnedOrders: returnedOrders.length,
        returnedAmount: returnedOrders.reduce((sum, order) => sum + order.total, 0),
        revenue,
        average: completedOrders.length ? Math.round(revenue / completedOrders.length) : 0,
        ...(includeProfit ? { cost, profit: revenue - cost } : {}),
      },
      topProducts: [...products.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue).slice(0, 20),
      orders: orders.map((order) => ({
        code: order.code,
        customer: order.customerName,
        payment: order.payment,
        status: order.status,
        grossSubtotal: order.subtotal + order.itemDiscountAmount,
        itemDiscountAmount: order.itemDiscountAmount,
        subtotal: order.subtotal,
        discountAmount: order.discountAmount,
        total: order.total,
        createdAt: order.createdAt,
        items: order.items.map((item) => ({ name: item.productName, unit: item.unit, quantity: Number(item.quantity), price: item.price, grossSubtotal: item.grossSubtotal || Math.round(item.price * Number(item.quantity)), discountType: item.discountType, discountValue: item.discountValue, discountAmount: item.discountAmount, subtotal: item.subtotal })),
      })),
    },
  });
}));

export default router;
