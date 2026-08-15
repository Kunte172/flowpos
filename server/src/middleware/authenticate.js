import { prisma } from "../lib/prisma.js";
import { HttpError } from "../utils/http-error.js";
import { verifyAccessToken } from "../utils/tokens.js";
import { asyncHandler } from "./async-handler.js";

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authorization = req.get("authorization");
  if (!authorization?.startsWith("Bearer ")) throw new HttpError(401, "Bạn cần đăng nhập để tiếp tục.");

  let payload;
  try {
    payload = verifyAccessToken(authorization.slice(7));
  } catch {
    throw new HttpError(401, "Phiên đăng nhập đã hết hạn.");
  }

  const session = await prisma.authSession.findFirst({
    where: { id: payload.sid, userId: payload.sub, revokedAt: null, expiresAt: { gt: new Date() }, user: { isActive: true } },
    include: { user: true },
  });

  if (!session) throw new HttpError(401, "Phiên đăng nhập không còn hiệu lực.");
  req.auth = { user: session.user, sessionId: session.id };
  next();
});
