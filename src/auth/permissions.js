export const PERMISSIONS = Object.freeze({
  DASHBOARD_VIEW: "dashboard:view",
  POS_USE: "pos:use",
  ORDERS_VIEW: "orders:view",
  ORDERS_UPDATE: "orders:update",
  ORDERS_DELETE: "orders:delete",
  INVENTORY_VIEW: "inventory:view",
  INVENTORY_UPDATE: "inventory:update",
  PRODUCTS_MANAGE: "products:manage",
  CUSTOMERS_VIEW: "customers:view",
  CUSTOMERS_UPDATE: "customers:update",
  REPORTS_VIEW: "reports:view",
  PROFIT_VIEW: "profit:view",
  INVOICES_VIEW: "invoices:view",
  PAYMENT_SETTINGS_MANAGE: "payment-settings:manage",
  E_INVOICE_MANAGE: "e-invoice:manage",
  AUDIT_VIEW: "audit:view",
  AUDIT_UNDO: "audit:undo",
  AUDIT_DELETE: "audit:delete",
  USERS_MANAGE: "users:manage",
});

const P = PERMISSIONS;

export const ROLE_PERMISSIONS = Object.freeze({
  OWNER: Object.values(P),
  ADMIN: [
    P.DASHBOARD_VIEW, P.POS_USE, P.ORDERS_VIEW, P.ORDERS_UPDATE,
    P.ORDERS_DELETE,
    P.INVENTORY_VIEW, P.INVENTORY_UPDATE, P.PRODUCTS_MANAGE,
    P.CUSTOMERS_VIEW, P.CUSTOMERS_UPDATE,
    P.REPORTS_VIEW, P.PROFIT_VIEW, P.INVOICES_VIEW, P.USERS_MANAGE,
    P.PAYMENT_SETTINGS_MANAGE,
    P.E_INVOICE_MANAGE,
    P.AUDIT_VIEW,
    P.AUDIT_UNDO,
  ],
  MANAGER: [
    P.DASHBOARD_VIEW, P.POS_USE, P.ORDERS_VIEW, P.ORDERS_UPDATE,
    P.INVENTORY_VIEW, P.INVENTORY_UPDATE, P.PRODUCTS_MANAGE, P.CUSTOMERS_VIEW,
    P.CUSTOMERS_UPDATE, P.REPORTS_VIEW, P.PROFIT_VIEW, P.INVOICES_VIEW,
    P.AUDIT_VIEW, P.AUDIT_UNDO,
  ],
  CASHIER: [
    P.DASHBOARD_VIEW, P.POS_USE, P.ORDERS_VIEW,
    P.CUSTOMERS_VIEW, P.CUSTOMERS_UPDATE, P.INVOICES_VIEW,
  ],
  WAREHOUSE: [
    P.DASHBOARD_VIEW, P.ORDERS_VIEW, P.INVENTORY_VIEW, P.INVENTORY_UPDATE,
  ],
  ACCOUNTANT: [
    P.DASHBOARD_VIEW, P.ORDERS_VIEW, P.REPORTS_VIEW, P.INVOICES_VIEW,
    P.E_INVOICE_MANAGE,
  ],
});

export const PAGE_PERMISSIONS = Object.freeze({
  dashboard: P.DASHBOARD_VIEW,
  pos: P.POS_USE,
  orders: P.ORDERS_VIEW,
  inventory: P.INVENTORY_VIEW,
  customers: P.CUSTOMERS_VIEW,
  reports: P.REPORTS_VIEW,
  activity: P.AUDIT_VIEW,
  team: P.USERS_MANAGE,
});

export function permissionsForRole(role) {
  return ROLE_PERMISSIONS[role] || [];
}

export function hasPermission(role, permission) {
  return permissionsForRole(role).includes(permission);
}
