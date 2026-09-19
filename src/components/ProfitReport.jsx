import { CircleDollarSign, Eye, Loader2, Percent, ReceiptText, WalletCards, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api/client";
import { money, shortDate } from "../utils/format";

function Metric({ label, value, icon: Icon, tone = "bg-blue-50 text-blue-700" }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-3"><span className={`grid size-10 place-items-center rounded-xl ${tone}`}><Icon size={19} /></span><div><p className="text-xs font-semibold text-slate-400">{label}</p><p className="mt-1 text-lg font-extrabold text-slate-900">{value}</p></div></div></div>;
}

function ProfitBars({ points, mode }) {
  const visible = mode === "daily" ? points.slice(-14) : points;
  const max = Math.max(...visible.map((point) => Math.abs(point.profit)), 1);
  return <div className="mt-5 flex h-56 min-w-180 items-end gap-2">{visible.map((point) => {
    const height = Math.max(point.profit === 0 ? 2 : 8, (Math.abs(point.profit) / max) * 100);
    const label = mode === "daily" ? point.key.slice(8, 10) : `T${Number(point.key.slice(5, 7))}`;
    return <div key={point.key} className="group flex h-full flex-1 flex-col justify-end gap-2"><div className="relative flex flex-1 items-end rounded-lg bg-slate-50"><div style={{ height: `${height}%` }} title={`${point.key}: ${money(point.profit)}`} className={`w-full rounded-lg transition ${point.profit < 0 ? "bg-rose-500 group-hover:bg-rose-600" : "bg-emerald-500 group-hover:bg-emerald-600"}`} /></div><span className="text-center text-[10px] text-slate-400">{label}</span></div>;
  })}</div>;
}

export default function ProfitReport() {
  const [data, setData] = useState(null);
  const [mode, setMode] = useState("daily");
  const [error, setError] = useState("");
  const [showMissingCost, setShowMissingCost] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch("/api/reports/profit")
      .then((result) => { if (active) setData(result.profit); })
      .catch((requestError) => { if (active) setError(requestError.message || "Không tải được báo cáo lợi nhuận."); });
    return () => { active = false; };
  }, []);

  const summary = useMemo(() => data?.[mode === "daily" ? "today" : "thisMonth"], [data, mode]);

  if (error) return <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-semibold text-rose-700">{error}</section>;
  if (!data || !summary) return <section className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-10 text-sm text-slate-500"><Loader2 size={18} className="animate-spin" /> Đang tính lợi nhuận...</section>;

  return <><section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="font-extrabold text-slate-950">Lợi nhuận bán hàng</h2><p className="mt-1 text-sm text-slate-500">Giá bán trừ giá nhập được chốt tại thời điểm tạo đơn</p></div><div className="inline-flex w-fit rounded-xl bg-slate-100 p-1"><button onClick={() => setMode("daily")} className={`rounded-lg px-3 py-2 text-xs font-bold ${mode === "daily" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>Theo ngày</button><button onClick={() => setMode("monthly")} className={`rounded-lg px-3 py-2 text-xs font-bold ${mode === "monthly" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>Theo tháng</button></div></div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label={mode === "daily" ? "Doanh thu hôm nay" : "Doanh thu tháng này"} value={money(summary.revenue)} icon={CircleDollarSign} />
      <Metric label="Giá vốn" value={money(summary.cost)} icon={ReceiptText} tone="bg-amber-50 text-amber-700" />
      <Metric label="Lợi nhuận" value={money(summary.profit)} icon={WalletCards} tone={summary.profit < 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"} />
      <Metric label="Biên lợi nhuận" value={`${summary.margin.toLocaleString("vi-VN")}%`} icon={Percent} tone="bg-violet-50 text-violet-700" />
    </div>
    {data.missingCostLines > 0 && <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800"><span className="min-w-0 flex-1">Có {data.missingCostLines} dòng hàng cũ chưa có giá nhập nên lợi nhuận lịch sử có thể cao hơn thực tế.</span><button type="button" onClick={() => setShowMissingCost(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-2 font-extrabold text-amber-900"><Eye size={15} /> Xem</button></div>}
    <div className="overflow-x-auto"><ProfitBars points={mode === "daily" ? data.daily : data.monthly} mode={mode} /></div>
    <p className="mt-3 text-xs text-slate-400">{mode === "daily" ? "14 ngày gần nhất (số liệu chi tiết được tính trong 30 ngày)" : "12 tháng gần nhất"}</p>
  </section>
  {showMissingCost && <div className="fixed inset-0 z-80 grid place-items-center bg-slate-950/55 p-3" role="dialog" aria-modal="true" aria-label="Các mặt hàng chưa có giá nhập"><section className="flex max-h-[88dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"><header className="flex items-start gap-3 border-b border-slate-200 px-4 py-4 sm:px-5"><div><h3 className="font-extrabold text-slate-950">Mặt hàng chưa có giá nhập</h3><p className="mt-1 text-xs text-slate-500">{data.missingCostLines} dòng được phát hiện trong dữ liệu lợi nhuận 12 tháng gần nhất.</p></div><button type="button" onClick={() => setShowMissingCost(false)} className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Đóng"><X size={20} /></button></header><div className="overflow-auto"><table className="w-full min-w-180 text-left text-sm"><thead className="sticky top-0 bg-slate-100 text-xs uppercase text-slate-600"><tr><th className="px-4 py-3">Hóa đơn</th><th className="px-4 py-3">Thời gian</th><th className="px-4 py-3">Mặt hàng</th><th className="px-4 py-3 text-right">Số lượng</th><th className="px-4 py-3 text-right">Doanh thu dòng</th></tr></thead><tbody className="divide-y divide-slate-100">{(data.missingCostItems || []).map((item, index) => <tr key={`${item.orderId}-${item.productId}-${index}`}><td className="px-4 py-3"><p className="font-bold text-slate-900">{item.orderId}</p><p className="mt-0.5 text-xs text-slate-500">{item.customer}</p></td><td className="whitespace-nowrap px-4 py-3 text-slate-500">{shortDate(item.createdAt)}</td><td className="px-4 py-3 font-semibold text-slate-800">{item.productName}</td><td className="px-4 py-3 text-right font-bold">{Number(item.quantity).toLocaleString("vi-VN")}</td><td className="px-4 py-3 text-right font-extrabold text-amber-800">{money(item.revenue)}</td></tr>)}</tbody></table></div>{data.missingCostTruncated && <footer className="border-t border-slate-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">Danh sách đang hiển thị 500 dòng mới nhất. Tổng số dòng thiếu giá nhập là {data.missingCostLines}.</footer>}</section></div>}
  </>;
}
