import { Filter, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import { useApp } from "../store/AppContext";
import { money, shortDate } from "../utils/format";

const statuses = ["Đang xử lý", "Đang giao", "Đã thanh toán", "Đã hủy"];

export default function OrdersPage() {
  const { orders, updateOrderStatus } = useApp();
  const { can } = useAuth();
  const canUpdate = can(PERMISSIONS.ORDERS_UPDATE);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Tất cả");
  const filtered = useMemo(() => orders.filter((order) =>
    (filter === "Tất cả" || order.status === filter)
    && `${order.id} ${order.customer}`.toLowerCase().includes(query.toLowerCase())), [filter, orders, query]);
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between"><div><h2 className="text-xl font-extrabold">Danh sách đơn hàng</h2><p className="mt-1 text-sm text-slate-500">Theo dõi và cập nhật trạng thái giao dịch</p></div><div className="flex flex-col gap-2 sm:flex-row"><label className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} className="h-10 rounded-xl border border-slate-200 pl-9 pr-3 text-sm" placeholder="Tìm đơn hàng..." /></label><label className="relative"><Filter size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-10 rounded-xl border border-slate-200 pl-9 pr-8 text-sm"><option>Tất cả</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label></div></div>
      <div className="overflow-x-auto"><table className="w-full min-w-220 text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Mã đơn</th><th className="px-5 py-3">Khách hàng</th><th className="px-5 py-3">Kênh bán</th><th className="px-5 py-3">Ngày tạo</th><th className="px-5 py-3">Tổng tiền</th><th className="px-5 py-3">Trạng thái</th></tr></thead><tbody>{filtered.map((order) => <tr key={order.id} className="border-t border-slate-100"><td className="px-5 py-4 font-bold text-blue-700">{order.id}</td><td className="px-5 py-4 font-semibold">{order.customer}</td><td className="px-5 py-4 text-slate-500">{order.channel}</td><td className="px-5 py-4 text-slate-500">{shortDate(order.createdAt)}</td><td className="px-5 py-4 font-bold">{money(order.total)}</td><td className="px-5 py-4"><select disabled={!canUpdate} title={canUpdate ? "Cập nhật trạng thái" : "Bạn chỉ có quyền xem"} value={order.status} onChange={(e) => updateOrderStatus(order.id, e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500">{statuses.map((status) => <option key={status}>{status}</option>)}</select></td></tr>)}</tbody></table></div>
    </section>
  );
}
