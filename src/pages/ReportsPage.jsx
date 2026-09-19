import { CircleDollarSign, FileSpreadsheet, Gauge, LayoutDashboard, PackageOpen, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import ProfitReport from "../components/ProfitReport";
import CustomReportBuilder from "../components/CustomReportBuilder";
import RevenueChart from "../components/RevenueChart";
import StatCard from "../components/StatCard";
import InventoryVelocityReport from "../components/InventoryVelocityReport";
import { useApp } from "../store/AppContext";
import { money } from "../utils/format";

export default function ReportsPage() {
  const { totals, products, orders } = useApp();
  const { can } = useAuth();
  const inventoryValue = products.reduce((sum, product) => sum + product.price * product.stock, 0);
  const average = orders.length ? totals.revenue / orders.length : 0;
  const [tab, setTab] = useState("overview");

  return <div className="space-y-5">
    <div className="grid grid-cols-3 rounded-xl bg-slate-200/70 p-1 sm:inline-grid"><button onClick={() => setTab("overview")} className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-[11px] font-bold sm:gap-2 sm:px-3 sm:text-sm ${tab === "overview" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}><LayoutDashboard size={16} /> Tổng quan</button><button onClick={() => setTab("velocity")} className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-[11px] font-bold sm:gap-2 sm:px-3 sm:text-sm ${tab === "velocity" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}><Gauge size={16} /> Nhịp bán</button><button onClick={() => setTab("custom")} className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-[11px] font-bold sm:gap-2 sm:px-3 sm:text-sm ${tab === "custom" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}><FileSpreadsheet size={16} /> Tạo báo cáo</button></div>
    {tab === "custom" ? <CustomReportBuilder /> : tab === "velocity" ? <InventoryVelocityReport /> : <>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard title="Doanh thu" value={money(totals.revenue)} caption="Không tính đơn đã hủy" icon={CircleDollarSign} />
      <StatCard title="Giá trị đơn trung bình" value={money(average)} caption="Doanh thu / số đơn" icon={ShoppingBag} tone="bg-emerald-50 text-emerald-700" />
      <StatCard title="Giá trị tồn kho" value={money(inventoryValue)} caption="Theo giá bán hiện tại" icon={PackageOpen} tone="bg-violet-50 text-violet-700" />
    </div>
    <RevenueChart data={totals.revenueData} />
    {can(PERMISSIONS.PROFIT_VIEW) && <ProfitReport />}
    </>}
  </div>;
}
