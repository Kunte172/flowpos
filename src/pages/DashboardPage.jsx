import { AlertTriangle, ChevronLeft, ChevronRight, CircleDollarSign, PackageCheck, ShoppingBag, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import RevenueChart from "../components/RevenueChart";
import StatCard from "../components/StatCard";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import { useApp } from "../store/AppContext";
import { money, shortDate } from "../utils/format";

export default function DashboardPage({ navigate }) {
  const { totals, orders, products } = useApp();
  const { user, can } = useAuth();
  const [stockPage, setStockPage] = useState(1);
  const stockPageSize = 5;
  const lowProducts = useMemo(() => products
    .filter((product) => product.isForSale !== false && product.stock <= product.minStock)
    .sort((a, b) => Number(a.stock > 0) - Number(b.stock > 0) || a.stock - b.stock || a.name.localeCompare(b.name, "vi")), [products]);
  const stockTotalPages = Math.max(1, Math.ceil(lowProducts.length / stockPageSize));
  const pagedLowProducts = lowProducts.slice((stockPage - 1) * stockPageSize, stockPage * stockPageSize);

  useEffect(() => {
    if (stockPage > stockTotalPages) setStockPage(stockTotalPages);
  }, [stockPage, stockTotalPages]);
  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-semibold text-blue-600">Xin chào, {user.fullName}</p><h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">Cửa hàng đang vận hành ổn định</h2><p className="mt-2 text-sm text-slate-500">Theo dõi doanh thu, đơn hàng và tồn kho trong một màn hình.</p></div>
        {can(PERMISSIONS.POS_USE) && <button onClick={() => navigate("pos")} className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-amber-500/20 transition hover:-translate-y-0.5 hover:bg-amber-600">+ Tạo đơn bán hàng</button>}
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Tổng doanh thu" value={money(totals.revenue)} caption="Từ các đơn chưa bị hủy" icon={CircleDollarSign} />
        <StatCard title="Tổng đơn hàng" value={totals.orderCount} caption="Tất cả kênh bán" icon={ShoppingBag} tone="bg-emerald-50 text-emerald-700" />
        <StatCard title="Khách hàng" value={totals.customers} caption="Đã lưu trong hệ thống" icon={Users} tone="bg-violet-50 text-violet-700" />
        <StatCard title="Sắp hết hàng" value={totals.lowStock} caption="Cần lên kế hoạch nhập" icon={AlertTriangle} tone="bg-rose-50 text-rose-700" />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <RevenueChart data={totals.revenueData} />
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3"><div className="min-w-0"><h2 className="font-extrabold">Cảnh báo tồn kho</h2><p className="mt-1 text-sm text-slate-500">Hết hàng được ưu tiên · tối đa 5 mục/trang</p></div><PackageCheck className="shrink-0 text-rose-500" /></div>
          <div className="mt-5 space-y-3">
            {pagedLowProducts.map((product) => (
              <button key={product.id} onClick={() => navigate("inventory")} className="flex w-full min-w-0 items-center justify-between gap-3 rounded-xl bg-rose-50 p-3 text-left transition hover:bg-rose-100">
                <div className="min-w-0"><p className="truncate text-sm font-bold text-slate-800">{product.name}</p><p className="truncate text-xs text-slate-500">{product.sku}</p></div>
                <span className="text-sm font-extrabold text-rose-700">{product.stock} {product.unit}</span>
              </button>
            ))}
            {!lowProducts.length && <p className="rounded-xl bg-emerald-50 px-4 py-8 text-center text-sm font-semibold text-emerald-700">Không có sản phẩm dưới ngưỡng tồn kho.</p>}
          </div>
          {lowProducts.length > 0 && <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-xs"><span className="text-slate-500">{lowProducts.length} sản phẩm cần chú ý</span><div className="flex items-center gap-2"><button aria-label="Trang tồn kho trước" disabled={stockPage === 1} onClick={() => setStockPage((page) => page - 1)} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft size={16} /></button><strong className="min-w-12 text-center">{stockPage}/{stockTotalPages}</strong><button aria-label="Trang tồn kho sau" disabled={stockPage === stockTotalPages} onClick={() => setStockPage((page) => page + 1)} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40"><ChevronRight size={16} /></button></div></div>}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between p-5"><div><h2 className="font-extrabold">Đơn hàng gần đây</h2><p className="mt-1 text-sm text-slate-500">Cập nhật ngay sau khi thanh toán</p></div><button className="text-sm font-bold text-blue-600" onClick={() => navigate("orders")}>Xem tất cả</button></div>
        <div className="overflow-x-auto"><table className="w-full min-w-180 text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Mã đơn</th><th className="px-5 py-3">Khách hàng</th><th className="px-5 py-3">Thời gian</th><th className="px-5 py-3">Tổng tiền</th><th className="px-5 py-3">Trạng thái</th></tr></thead><tbody>{orders.slice(0, 5).map((order) => <tr className="border-t border-slate-100" key={order.id}><td className="px-5 py-4 font-bold text-blue-700">{order.id}</td><td className="px-5 py-4 font-semibold">{order.customer}</td><td className="px-5 py-4 text-slate-500">{shortDate(order.createdAt)}</td><td className="px-5 py-4 font-bold">{money(order.total)}</td><td className="px-5 py-4"><span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">{order.status}</span></td></tr>)}</tbody></table></div>
      </section>
    </div>
  );
}
