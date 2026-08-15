import { prisma } from "../lib/prisma.js";
import { clientIp } from "../utils/user.js";
import { createRefreshToken, hashToken, refreshExpiresAt, signAccessToken } from "../utils/tokens.js";

export async function createSession(user, req, db = prisma) {
  const refreshToken = createRefreshToken();
  const session = await db.authSession.create({
    data: {
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      userAgent: req.get("user-agent")?.slice(0, 500) || null,
      ipAddress: clientIp(req),
      expiresAt: refreshExpiresAt(),
    },
  });

  return { refreshToken, accessToken: signAccessToken(user, session.id), session };
}
