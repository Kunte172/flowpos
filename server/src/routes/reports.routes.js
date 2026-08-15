import { Router } from "express";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";

const router = Router();
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1_000;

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

  for (const order of orders) {
    const cost = order.items.reduce((sum, item) => {
      if (item.purchasePrice === 0 && item.subtotal > 0) missingCostLines += 1;
      return sum + item.purchasePrice * item.quantity;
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
      status: { not: "Đã hủy" },
      createdAt: { gte: start },
    },
    select: {
      total: true,
      createdAt: true,
      items: { select: { purchasePrice: true, quantity: true, subtotal: true } },
    },
  });

  res.json({ profit: buildProfitReport(orders) });
}));

export default router;
