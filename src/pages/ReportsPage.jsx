import { CircleDollarSign, PackageOpen, ShoppingBag } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import ProfitReport from "../components/ProfitReport";
import RevenueChart from "../components/RevenueChart";
import StatCard from "../components/StatCard";
import { useApp } from "../store/AppContext";
import { money } from "../utils/format";

export default function ReportsPage() {
  const { totals, products, orders } = useApp();
  const { can } = useAuth();
  const inventoryValue = products.reduce((sum, product) => sum + product.price * product.stock, 0);
  const average = orders.length ? totals.revenue / orders.length : 0;

  return <div className="space-y-6">
    <div><h2 className="text-2xl font-extrabold">Báo cáo kinh doanh</h2><p className="mt-1 text-sm text-slate-500">Tổng hợp dữ liệu trực tiếp từ đơn hàng và kho</p></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard title="Doanh thu" value={money(totals.revenue)} caption="Không tính đơn đã hủy" icon={CircleDollarSign} />
      <StatCard title="Giá trị đơn trung bình" value={money(average)} caption="Doanh thu / số đơn" icon={ShoppingBag} tone="bg-emerald-50 text-emerald-700" />
      <StatCard title="Giá trị tồn kho" value={money(inventoryValue)} caption="Theo giá bán hiện tại" icon={PackageOpen} tone="bg-violet-50 text-violet-700" />
    </div>
    <RevenueChart data={totals.revenueData} />
    {can(PERMISSIONS.PROFIT_VIEW) && <ProfitReport />}
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-extrabold">Sản phẩm có lượng tồn thấp</h2><div className="mt-4 space-y-3">{[...products].sort((a, b) => a.stock - b.stock).slice(0, 5).map((product) => <div key={product.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3"><div><p className="text-sm font-bold">{product.name}</p><p className="text-xs text-slate-400">{product.sku}</p></div><span className="text-sm font-extrabold text-rose-700">{product.stock} {product.unit}</span></div>)}</div></section>
  </div>;
}
