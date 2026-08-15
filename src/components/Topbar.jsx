import { Bell, LogOut, Menu, Search } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { navItems } from "./Sidebar";

export default function Topbar({ active, onMenu }) {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const title = navItems.find((item) => item.id === active)?.label || "Tổng quan";

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
  };
  return (
    <header className="sticky top-0 z-30 flex h-18 items-center border-b border-slate-200 bg-white/90 px-4 backdrop-blur-xl sm:px-6">
      <button aria-label="Mở menu" className="mr-3 rounded-xl border border-slate-200 p-2 lg:hidden" onClick={onMenu}><Menu size={20} /></button>
      <div><p className="text-[11px] font-semibold text-slate-400 sm:hidden">FlowPOS</p><h1 className="text-lg font-extrabold text-slate-950 sm:text-xl">{title}</h1></div>
      <div className="ml-auto flex items-center gap-2">
        <label className="relative hidden md:block">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="h-10 w-64 rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm focus:border-blue-400 focus:bg-white" placeholder="Tìm đơn hàng, vật tư..." />
        </label>
        <button aria-label="Thông báo" className="relative grid size-10 place-items-center rounded-xl border border-slate-200 text-slate-500 hover:text-blue-600">
          <Bell size={19} /><span className="absolute right-2 top-2 size-2 rounded-full bg-rose-500 ring-2 ring-white" />
        </button>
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
