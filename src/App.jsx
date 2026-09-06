import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import AuthPage from "./auth/AuthPage";
import { useAuth } from "./auth/AuthContext";
import { PAGE_PERMISSIONS } from "./auth/permissions";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import CustomersPage from "./pages/CustomersPage";
import DashboardPage from "./pages/DashboardPage";
import ActivityPage from "./pages/ActivityPage";
import InventoryPage from "./pages/InventoryPage";
import InvoicesPage from "./pages/InvoicesPage";
import PosPage from "./pages/PosPage";
import ReportsPage from "./pages/ReportsPage";
import TeamPage from "./pages/TeamPage";
import { useApp } from "./store/AppContext";
import { AppProvider } from "./store/AppContext";

const pages = {
  dashboard: DashboardPage,
  pos: PosPage,
  orders: InvoicesPage,
  inventory: InventoryPage,
  customers: CustomersPage,
  reports: ReportsPage,
  activity: ActivityPage,
  team: TeamPage,
};

function AppShell() {
  const [active, setActive] = useState("dashboard");
  const [menuOpen, setMenuOpen] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  const { totals, loading, slowLoading, error, refresh } = useApp();
  const { can } = useAuth();
  const allowedActive = can(PAGE_PERMISSIONS[active]) ? active : "dashboard";
  const Page = pages[allowedActive];
  const shouldAutoCloseMenu = () => window.matchMedia("(max-width: 1366px), (pointer: coarse)").matches;
  const navigate = (pageId) => {
    if (pages[pageId] && can(PAGE_PERMISSIONS[pageId])) {
      setActive(pageId);
      if (shouldAutoCloseMenu()) setMenuOpen(false);
    }
  };

  useEffect(() => {
    const pageFromUrl = new URLSearchParams(window.location.search).get("page");
    if (pageFromUrl) navigate(pageFromUrl);
    const onServiceWorkerMessage = (event) => {
      if (event.data?.type === "FLOWPOS_NAVIGATE") navigate(event.data.page);
    };
    navigator.serviceWorker?.addEventListener("message", onServiceWorkerMessage);
    return () => navigator.serviceWorker?.removeEventListener("message", onServiceWorkerMessage);
  }, [can]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const syncSidebar = (event) => setMenuOpen(event.matches);
    desktop.addEventListener("change", syncSidebar);
    return () => desktop.removeEventListener("change", syncSidebar);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar active={allowedActive} onChange={navigate} open={menuOpen} onClose={() => setMenuOpen(false)} lowStock={totals.lowStock} />
      <div className={`min-w-0 transition-[padding] duration-300 ${menuOpen ? "lg:pl-68" : "lg:pl-0"}`}>
        <Topbar active={allowedActive} menuOpen={menuOpen} onMenu={() => setMenuOpen((value) => !value)} navigate={navigate} />
        <main onPointerDownCapture={() => { if (menuOpen && shouldAutoCloseMenu()) setMenuOpen(false); }} className="min-w-0 overflow-x-clip p-3 sm:p-5 lg:p-6">
          {error && <div role="alert" className="mb-5 flex items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"><span>{error}</span><button onClick={refresh} className="rounded-lg bg-white px-3 py-1.5">Thử lại</button></div>}
          {slowLoading && !error && <div role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">Máy chủ cloud đang khởi động. Lần truy cập đầu tiên có thể mất khoảng một phút, vui lòng giữ trang này mở.</div>}
          {loading && <div className="mb-5 h-1 overflow-hidden rounded-full bg-blue-100"><motion.div className="h-full w-1/3 bg-blue-600" animate={{ x: ["-100%", "300%"] }} transition={{ repeat: Infinity, duration: 1.2 }} /></div>}
          <AnimatePresence mode="wait">
            <motion.div className="min-w-0" key={allowedActive} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
              <Page navigate={navigate} sidebarOpen={menuOpen} closeSidebar={() => setMenuOpen(false)} />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function LoadingScreen() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 8_000);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50" role="status" aria-live="polite">
      <div className="text-center">
        <span className="mx-auto block size-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
        <p className="mt-4 text-sm font-semibold text-slate-600">{slow ? "Máy chủ cloud đang khởi động, có thể mất khoảng một phút..." : "Đang kiểm tra phiên đăng nhập..."}</p>
      </div>
    </div>
  );
}

export default function App() {
  const { user, initializing } = useAuth();

  if (initializing) return <LoadingScreen />;
  if (!user) return <AuthPage />;

  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
