export function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    storeName: user.storeName,
    storeId: user.storeId,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export function clientIp(req) {
  return req.ip?.slice(0, 64) || null;
}
