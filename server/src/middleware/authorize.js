import { roleHasPermission } from "../config/rbac.js";
import { HttpError } from "../utils/http-error.js";

export function authorizePermission(permission) {
  return (req, _res, next) => {
    if (!req.auth?.user) {
      return next(new HttpError(401, "Bạn cần đăng nhập để tiếp tục."));
    }

    if (!roleHasPermission(req.auth.user.role, permission)) {
      return next(new HttpError(403, "Bạn không có quyền thực hiện thao tác này."));
    }

    next();
  };
}

export function authorizeRoles(...roles) {
  return (req, _res, next) => {
    if (!req.auth?.user) {
      return next(new HttpError(401, "Bạn cần đăng nhập để tiếp tục."));
    }

    if (!roles.includes(req.auth.user.role)) {
      return next(new HttpError(403, "Vai trò của bạn không được phép truy cập."));
    }

    next();
  };
}

export function authorizeAnyPermission(...permissions) {
  return (req, _res, next) => {
    if (!req.auth?.user) {
      return next(new HttpError(401, "Bạn cần đăng nhập để tiếp tục."));
    }

    const allowed = permissions.some((permission) => roleHasPermission(req.auth.user.role, permission));
    if (!allowed) {
      return next(new HttpError(403, "Bạn không có quyền truy cập dữ liệu này."));
    }

    next();
  };
}
