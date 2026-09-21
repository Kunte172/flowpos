import { Router } from "express";
import { PERMISSIONS } from "../config/rbac.js";
import { prisma } from "../lib/prisma.js";
import { asyncHandler } from "../middleware/async-handler.js";
import { authenticate } from "../middleware/authenticate.js";
import { authorizePermission } from "../middleware/authorize.js";
import { publicOrder } from "../utils/order.js";
import { publicProduct } from "../utils/product.js";

const router = Router();

router.get("/", authenticate, authorizePermission(PERMISSIONS.DASHBOARD_VIEW), asyncHandler(async (req, res) => {
  const storeId = req.auth.user.storeId;
  const [revenue, orderCount, customerCount, products, recentOrders, revenueOrders] = await Promise.all([
    prisma.order.aggregate({ where: { storeId, isDeleted: false, status: "Đã hoàn thành" }, _sum: { total: true } }),
    prisma.order.count({ where: { storeId, isDeleted: false, status: "Đã hoàn thành" } }),
    prisma.customer.count({ where: { storeId, isActive: true } }),
    prisma.product.findMany({ where: { storeId, isActive: true }, orderBy: { stock: "asc" } }),
    prisma.order.findMany({ where: { storeId, isDeleted: false }, include: { items: true }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.order.findMany({ where: { storeId, isDeleted: false, status: "Đã hoàn thành", createdAt: { gte: new Date(new Date().getFullYear(), 0, 1) } }, select: { total: true, createdAt: true } }),
  ]);

  const revenueData = Array(12).fill(0);
  for (const order of revenueOrders) revenueData[order.createdAt.getMonth()] += order.total;
  const lowProducts = products.filter((product) => product.isForSale && Number(product.stock) <= Number(product.minStock)).slice(0, 10);

  res.json({
    totals: {
      revenue: revenue._sum.total || 0,
      orderCount,
      customers: customerCount,
      lowStock: products.filter((product) => product.isForSale && Number(product.stock) <= Number(product.minStock)).length,
      revenueData,
    },
    lowProducts: lowProducts.map(publicProduct),
    recentOrders: recentOrders.map(publicOrder),
  });
}));

export default router;
