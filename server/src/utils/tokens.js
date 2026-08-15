import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { env, isProduction } from "../config/env.js";

export const REFRESH_COOKIE = "flowpos_refresh";

export function createRefreshToken() {
  return crypto.randomBytes(64).toString("base64url");
}

export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function refreshExpiresAt() {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + env.REFRESH_TOKEN_DAYS);
  return expiresAt;
}

export function signAccessToken(user, sessionId) {
  return jwt.sign(
    { role: user.role, sid: sessionId },
    env.JWT_ACCESS_SECRET,
    { subject: user.id, expiresIn: env.ACCESS_TOKEN_TTL, issuer: "flowpos-api", audience: "flowpos-web" },
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET, { issuer: "flowpos-api", audience: "flowpos-web" });
}

export function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: env.COOKIE_SAME_SITE || (isProduction ? "none" : "lax"),
    path: "/api/auth",
    maxAge: env.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  };
}

export function clearRefreshCookie(res) {
  const { maxAge: _maxAge, ...options } = refreshCookieOptions();
  res.clearCookie(REFRESH_COOKIE, options);
}
