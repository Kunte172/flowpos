export function writeAudit(db, { user, action, entityType, entityId = null, details = null }) {
  return db.auditLog.create({
    data: {
      storeId: user.storeId,
      userId: user.id,
      userName: user.fullName,
      action,
      entityType,
      entityId,
      details,
    },
  });
}
