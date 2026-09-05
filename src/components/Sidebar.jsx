import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3, Boxes, ClipboardList, History, LayoutDashboard,
  ShoppingCart, UserCog, Users, X, Zap,
} from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import { useEffect } from "react";
import PwaInstallButton from "./PwaInstallButton";

export const navItems = [
  { id: "dashboard", label: "Tổng quan", icon: LayoutDashboard, permission: PERMISSIONS.DASHBOARD_VIEW },
  { id: "pos", label: "Bán hàng", icon: ShoppingCart, permission: PERMISSIONS.POS_USE },
  { id: "orders", label: "Đơn hàng & hóa đơn", icon: ClipboardList, permission: PERMISSIONS.ORDERS_VIEW },
  { id: "inventory", label: "Kho & vật tư", icon: Boxes, permission: PERMISSIONS.INVENTORY_VIEW },
  { id: "customers", label: "Khách hàng", icon: Users, permission: PERMISSIONS.CUSTOMERS_VIEW },
  { id: "reports", label: "Báo cáo", icon: BarChart3, permission: PERMISSIONS.REPORTS_VIEW },
  { id: "activity", label: "Nhật ký hoạt động", icon: History, permission: PERMISSIONS.AUDIT_VIEW },
  { id: "team", label: "Nhân viên & quyền", icon: UserCog, permission: PERMISSIONS.USERS_MANAGE },
];

export default function Sidebar({ active, onChange, open, onClose, lowStock }) {
  const { user, can } = useAuth();
  const roles = { OWNER: "Chủ cửa hàng", ADMIN: "Quản trị viên", MANAGER: "Quản lý", CASHIER: "Thu ngân", WAREHOUSE: "Nhân viên kho", ACCOUNTANT: "Kế toán" };
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const syncScrollLock = () => {
      document.body.style.overflow = open && window.innerWidth < 1024 ? "hidden" : previousOverflow;
    };
    syncScrollLock();
    window.addEventListener("resize", syncScrollLock);
    return () => {
      window.removeEventListener("resize", syncScrollLock);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);
  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.button
            aria-label="Đóng menu"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-60 touch-none bg-slate-950/40 lg:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <aside className={`fixed inset-y-0 left-0 z-70 flex w-68 max-w-[86vw] flex-col overscroll-contain border-r border-slate-200 bg-white p-4 shadow-2xl transition-transform duration-300 lg:max-w-none lg:shadow-none ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-2 py-2">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20"><Zap size={20} fill="currentColor" /></span>
            <div className="min-w-0"><div className="flex items-center gap-2"><strong className="text-lg text-slate-950">FlowPOS</strong><span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">v2.4.0</span></div><p className="truncate whitespace-nowrap text-[10px] font-bold uppercase tracking-widest text-slate-400">Tablet edition</p></div>
          </div>
          <button aria-label="Đóng menu" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-medium text-slate-500">Cửa hàng đang chọn</p>
          <p className="mt-1 text-sm font-bold text-slate-900">{user.storeName}</p>
          <p className="text-xs text-slate-500">Tài khoản {roles[user.role] || user.role}</p>
        </div>

        <nav className="mt-5 flex-1 space-y-1 overflow-y-auto" aria-label="Điều hướng chính">
          {navItems.filter((item) => can(item.permission)).map((item) => {
            const Icon = item.icon;
            const selected = item.id === active;
            return (
              <button
                key={item.id}
                onClick={() => { onChange(item.id); if (window.innerWidth < 1024) onClose(); }}
                className={`relative flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition ${selected ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}
              >
                {selected && <motion.span layoutId="active-nav" className="absolute inset-y-2 left-0 w-1 rounded-full bg-blue-600" />}
                <Icon size={19} /> {item.label}
                {item.id === "inventory" && lowStock > 0 && <span className="ml-auto rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">{lowStock}</span>}
              </button>
            );
          })}
        </nav>

        <PwaInstallButton />

        <div className="mt-2 rounded-2xl bg-slate-950 p-3 text-white">
          <p className="truncate text-sm font-bold">{user.fullName}</p>
          <p className="truncate text-xs text-slate-400">{roles[user.role] || user.role}</p>
        </div>
      </aside>
    </>
  );
}
