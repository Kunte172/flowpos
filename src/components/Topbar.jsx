import { LogOut, Menu, Search, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { navItems } from "./Sidebar";
import NotificationCenter from "./NotificationCenter";

export default function Topbar({ active, menuOpen, onMenu, navigate }) {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const title = navItems.find((item) => item.id === active)?.label || "Tổng quan";

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
  };
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center border-b border-slate-200 bg-white/90 px-3 backdrop-blur-xl sm:px-5">
      <button aria-label={menuOpen ? "Đóng menu" : "Mở menu"} aria-expanded={menuOpen} className="mr-3 rounded-xl border border-slate-200 p-2" onClick={onMenu}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button>
      <div className="min-w-0"><p className="text-[10px] font-semibold leading-none text-slate-400 sm:hidden">FlowPOS</p><h1 className="max-w-[45vw] truncate whitespace-nowrap text-base font-extrabold leading-6 text-slate-950 sm:max-w-none sm:text-xl">{title}</h1></div>
      <div className="ml-auto flex items-center gap-2">
        <label className="relative hidden md:block">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="h-10 w-64 rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm focus:border-blue-400 focus:bg-white" placeholder="Tìm đơn hàng, vật tư..." />
        </label>
        <NotificationCenter navigate={navigate} />
        <div className="hidden text-right sm:block">
          <p className="max-w-36 truncate text-xs font-bold text-slate-800">{user.fullName}</p>
          <p className="max-w-36 truncate text-[11px] text-slate-500">{user.email}</p>
        </div>
        <button
          aria-label="Đăng xuất"
          className="grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
          disabled={loggingOut}
          onClick={handleLogout}
          title="Đăng xuất"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
