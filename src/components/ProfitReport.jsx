import { CircleDollarSign, Loader2, Percent, ReceiptText, WalletCards } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api/client";
import { money } from "../utils/format";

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

  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="font-extrabold text-slate-950">Lợi nhuận bán hàng</h2><p className="mt-1 text-sm text-slate-500">Giá bán trừ giá nhập được chốt tại thời điểm tạo đơn</p></div><div className="inline-flex w-fit rounded-xl bg-slate-100 p-1"><button onClick={() => setMode("daily")} className={`rounded-lg px-3 py-2 text-xs font-bold ${mode === "daily" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>Theo ngày</button><button onClick={() => setMode("monthly")} className={`rounded-lg px-3 py-2 text-xs font-bold ${mode === "monthly" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>Theo tháng</button></div></div>
    <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label={mode === "daily" ? "Doanh thu hôm nay" : "Doanh thu tháng này"} value={money(summary.revenue)} icon={CircleDollarSign} />
      <Metric label="Giá vốn" value={money(summary.cost)} icon={ReceiptText} tone="bg-amber-50 text-amber-700" />
      <Metric label="Lợi nhuận" value={money(summary.profit)} icon={WalletCards} tone={summary.profit < 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"} />
      <Metric label="Biên lợi nhuận" value={`${summary.margin.toLocaleString("vi-VN")}%`} icon={Percent} tone="bg-violet-50 text-violet-700" />
    </div>
    {data.missingCostLines > 0 && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">Có {data.missingCostLines} dòng hàng cũ chưa có giá nhập nên lợi nhuận lịch sử có thể cao hơn thực tế.</p>}
    <div className="overflow-x-auto"><ProfitBars points={mode === "daily" ? data.daily : data.monthly} mode={mode} /></div>
    <p className="mt-3 text-xs text-slate-400">{mode === "daily" ? "14 ngày gần nhất (số liệu chi tiết được tính trong 30 ngày)" : "12 tháng gần nhất"}</p>
  </section>;
}
