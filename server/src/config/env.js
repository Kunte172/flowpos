import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  FRONTEND_URL: z.string().min(1).default("http://localhost:5173").transform((value, context) => {
    const rawUrls = value.split(",").map((item) => item.trim()).filter(Boolean);
    if (!rawUrls.length || rawUrls.some((item) => !z.url().safeParse(item).success)) {
      context.addIssue({ code: "custom", message: "FRONTEND_URL phải chứa một hoặc nhiều URL hợp lệ, ngăn cách bằng dấu phẩy" });
      return z.NEVER;
    }
    return [...new Set(rawUrls.map((item) => new URL(item).origin))];
  }),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32, "JWT_ACCESS_SECRET phải có ít nhất 32 ký tự"),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).optional(),
  ALLOW_PUBLIC_REGISTRATION: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  console.error("Cấu hình môi trường không hợp lệ:", result.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = result.data;
export const isProduction = env.NODE_ENV === "production";
