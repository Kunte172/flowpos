import crypto from "node:crypto";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { LATEST_MIGRATION } from "./config/database.js";
import { env } from "./config/env.js";
import { prisma } from "./lib/prisma.js";
import { errorHandler, notFound } from "./middleware/error-handler.js";
import authRoutes from "./routes/auth.routes.js";
import auditLogsRoutes from "./routes/audit-logs.routes.js";
import customersRoutes from "./routes/customers.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import ordersRoutes from "./routes/orders.routes.js";
import paymentSettingsRoutes from "./routes/payment-settings.routes.js";
import productsRoutes from "./routes/products.routes.js";
import reportsRoutes from "./routes/reports.routes.js";
import setupRoutes from "./routes/setup.routes.js";
import stockReceiptsRoutes from "./routes/stock-receipts.routes.js";
import usersRoutes from "./routes/users.routes.js";

export const app = express();
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1_000,
  limit: 600,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau." },
});

app.set("trust proxy", 1);
app.use((req, res, next) => {
  req.requestId = req.get("x-request-id")?.slice(0, 100) || crypto.randomUUID();
  res.setHeader("X-Request-Id", req.requestId);
  next();
});
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || env.FRONTEND_URL.includes(origin)) return callback(null, true);
    return callback(new Error("Origin không được phép truy cập FlowPOS API."));
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
}));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use("/api", (_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const migrations = await prisma.$queryRaw`
      SELECT "migration_name"
      FROM "_prisma_migrations"
      WHERE "migration_name" = ${LATEST_MIGRATION} AND "finished_at" IS NOT NULL AND "rolled_back_at" IS NULL
      LIMIT 1
    `;
    if (!migrations.length) {
      return res.status(503).json({ status: "error", database: "connected", schema: "outdated", expectedMigration: LATEST_MIGRATION });
    }
    res.json({ status: "ok", database: "connected", schema: "ready", migration: LATEST_MIGRATION });
  } catch (error) {
    console.error("Health check failed:", error);
    res.status(503).json({ status: "error", database: "unavailable", schema: "unknown" });
  }
});
app.use("/api", apiLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/audit-logs", auditLogsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/stock-receipts", stockReceiptsRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/payment-settings", paymentSettingsRoutes);
app.use("/api/customers", customersRoutes);
app.use("/api/setup", setupRoutes);
app.use("/api/users", usersRoutes);
app.use(notFound);
app.use(errorHandler);
