import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { HttpError } from "../utils/http-error.js";

export function notFound(req, _res, next) {
  next(new HttpError(404, `Không tìm thấy API ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, req, res, _next) {
  if (error instanceof ZodError) {
    return res.status(422).json({
      message: "Dữ liệu gửi lên chưa hợp lệ.",
      errors: error.flatten().fieldErrors,
      issues: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      requestId: req.requestId,
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return res.status(409).json({ message: "Dữ liệu này đã tồn tại trong hệ thống.", requestId: req.requestId });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2021", "P2022"].includes(error.code)) {
    return res.status(503).json({
      code: "DATABASE_MIGRATION_REQUIRED",
      message: "Cơ sở dữ liệu chưa được cập nhật cho phiên bản mới. Hãy chạy npm run db:update trong thư mục server, sau đó khởi động lại backend.",
      requestId: req.requestId,
    });
  }

  if (error instanceof Prisma.PrismaClientValidationError && /Unknown (argument|field)/i.test(error.message)) {
    return res.status(503).json({
      code: "PRISMA_CLIENT_OUTDATED",
      message: "Prisma Client đang dùng bản cũ. Hãy chạy npm run db:update trong thư mục server, sau đó tắt và mở lại backend.",
      requestId: req.requestId,
    });
  }

  const status = error.status || 500;
  if (status >= 500) console.error(`[${req.requestId || "no-request-id"}]`, error);
  return res.status(status).json({
    message: status >= 500 ? "Máy chủ gặp lỗi, vui lòng thử lại sau." : error.message,
    ...(error.details ? { errors: error.details } : {}),
    requestId: req.requestId,
  });
}
