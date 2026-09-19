import { AlertTriangle, Boxes, CloudSun, Download, Gauge, Loader2, PackagePlus, TrendingDown, TrendingUp } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api/client";
import { money } from "../utils/format";
import { searchRelevance } from "../utils/search";
import SearchField from "./SearchField";

const PERIODS = [7, 30, 90];
const VIEWS = [
  ["FAST", "Tín hiệu bán tốt", TrendingUp],
  ["REORDER", "Cần nhập sớm", PackagePlus],
  ["SLOW", "Chậm luân chuyển", TrendingDown],
  ["ALL", "Tất cả", Boxes],
];

function quantity(value) {
  return Number(value || 0).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}

function confidenceLabel(value) {
  if (value === "HIGH") return ["Cao", "bg-emerald-100 text-emerald-700"];
  if (value === "MEDIUM") return ["Vừa", "bg-amber-100 text-amber-700"];
  return ["Sơ bộ", "bg-slate-100 text-slate-600"];
}

function Metric({ label, value, note, icon: Icon, tone }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start gap-3"><span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={19} /></span><div className="min-w-0"><p className="text-xs font-bold text-slate-500">{label}</p><p className="mt-1 text-xl font-black text-slate-950">{value}</p>{note && <p className="mt-1 text-[11px] leading-4 text-slate-400">{note}</p>}</div></div></div>;
}

function filterRows(products, view) {
  if (view === "FAST") return products.filter((item) => item.isFast).sort((a, b) => b.velocityScore - a.velocityScore || b.unitsSold - a.unitsSold);
  if (view === "REORDER") return products.filter((item) => item.needsReorder).sort((a, b) => b.recommendedQuantity - a.recommendedQuantity || b.velocityScore - a.velocityScore);
  if (view === "SLOW") return products.filter((item) => item.isSlow).sort((a, b) => b.stockAgeDays - a.stockAgeDays || b.stock - a.stock);
  return products;
}

async function exportAnalysis(analysis) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();
  const rows = analysis.products.map((item) => ({
    "Mã sản phẩm": item.sku,
    "Tên sản phẩm": item.name,
    "Phân loại": item.category,
    "Đơn vị": item.unit,
    "Đã bán": item.unitsSold,
    "Số ngày có bán": item.salesDays,
    "Số hóa đơn": item.orders,
    "Tồn hiện tại": item.stock,
    "Tồn tối thiểu": item.minStock,
    "Nhập trong kỳ": item.inboundUnits,
    "Trung bình/ngày": item.dailyRate,
    "Dự kiến 7 ngày": item.weeklyDemand,
    "Số ngày đủ hàng": item.stockCoverDays ?? "Chưa có lượt bán",
    "Gợi ý nhập tham khảo": item.recommendedQuantity,
    "Điểm nhịp bán": item.velocityScore,
    "Độ tin cậy": confidenceLabel(item.confidence)[0],
    "Tín hiệu bán tốt": item.isFast ? "Có" : "Không",
    "Cần nhập sớm": item.needsReorder ? "Có" : "Không",
    "Chậm luân chuyển": item.isSlow ? "Có" : "Không",
    "Có thể theo mùa": item.seasonalHint ? "Có" : "Không",
  }));
  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet["!cols"] = [{ wch: 16 }, { wch: 36 }, { wch: 18 }, { wch: 10 }, ...Array(16).fill({ wch: 18 })];
  XLSX.utils.book_append_sheet(workbook, sheet, "Nhịp bán tồn kho");
  XLSX.writeFile(workbook, `flowpos-nhip-ban-${analysis.periodDays}-ngay.xlsx`);
}

export default function InventoryVelocityReport() {
  const [days, setDays] = useState(30);
  const [view, setView] = useState("FAST");
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(50);
  const [exporting, setExporting] = useState(false);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    apiFetch(`/api/reports/inventory-velocity?days=${days}`)
      .then((result) => { if (active) setAnalysis(result.analysis); })
      .catch((requestError) => { if (active) setError(requestError.message || "Không tải được phân tích nhịp bán."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [days]);

  useEffect(() => { setVisibleCount(50); }, [view, deferredQuery, days]);

  const rows = useMemo(() => {
    const source = filterRows(analysis?.products || [], view);
    const term = deferredQuery.trim();
    if (!term) return source;
    return source
      .map((item) => ({ item, relevance: searchRelevance({ primary: item.name, code: item.sku, fields: [item.category] }, term) }))
      .filter(({ relevance }) => relevance >= 0)
      .sort((a, b) => b.relevance - a.relevance)
      .map(({ item }) => item);
  }, [analysis, view, deferredQuery]);

  if (error) return <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-semibold text-rose-700">{error}</section>;
  if (loading || !analysis) return <section className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-sm font-semibold text-slate-500"><Loader2 size={19} className="animate-spin" /> Đang phân tích dữ liệu bán và tồn kho...</section>;

  const dataLabel = analysis.dataConfidence === "HIGH" ? "Đủ độ tin cậy" : analysis.dataConfidence === "MEDIUM" ? "Độ tin cậy vừa" : "Dữ liệu còn sơ bộ";
  return <div className="space-y-4">
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"><div><div className="flex items-center gap-2"><Gauge size={20} className="text-blue-600" /><h2 className="font-extrabold text-slate-950">Nhịp bán & tồn kho</h2></div><p className="mt-1 text-sm text-slate-500">Xếp hạng theo số lượng bán, số ngày phát sinh bán và tỷ lệ bán so với tồn hiện tại.</p></div><div className="flex flex-wrap items-center gap-2"><div className="inline-flex rounded-xl bg-slate-100 p-1">{PERIODS.map((value) => <button key={value} type="button" onClick={() => setDays(value)} className={`rounded-lg px-3 py-2 text-xs font-extrabold ${days === value ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>{value} ngày</button>)}</div><button type="button" disabled={exporting} onClick={async () => { setExporting(true); try { await exportAnalysis(analysis); } finally { setExporting(false); } }} className="inline-flex h-10 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-extrabold text-emerald-700 disabled:opacity-50">{exporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Xuất Excel</button></div></div>
      <div className={`mt-4 flex items-start gap-2 rounded-xl px-3 py-3 text-xs font-semibold ${analysis.dataConfidence === "LOW" ? "bg-amber-50 text-amber-800" : "bg-blue-50 text-blue-800"}`}><AlertTriangle size={17} className="mt-0.5 shrink-0" /><p><strong>{dataLabel}:</strong> cửa hàng mới có {analysis.observedDays} ngày dữ liệu trong kỳ {analysis.periodDays} ngày. FlowPOS không kết luận tồn lâu trước 30 ngày; kết quả nhập hàng là dự kiến tham khảo cho 7 ngày tới.</p></div>
      {analysis.truncated && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">Dữ liệu vượt 50.000 hóa đơn trong kỳ. Hãy chọn kỳ ngắn hơn để kết quả đầy đủ.</p>}
    </section>

    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <Metric label="Đã bán trong kỳ" value={`${quantity(analysis.summary.totalUnitsSold)} sản phẩm`} note={`${analysis.summary.productsWithSales}/${analysis.summary.products} mặt hàng có bán`} icon={TrendingUp} tone="bg-blue-50 text-blue-700" />
      <Metric label="Tín hiệu bán tốt" value={quantity(analysis.summary.fastMoving)} note="Cần từ 2 lượt hoặc 4 sản phẩm bán" icon={Gauge} tone="bg-emerald-50 text-emerald-700" />
      <Metric label="Cần nhập sớm" value={quantity(analysis.summary.reorderCandidates)} note="Dựa trên tồn và nhu cầu 7 ngày" icon={PackagePlus} tone="bg-amber-50 text-amber-700" />
      <Metric label="Chậm luân chuyển" value={quantity(analysis.summary.slowMoving)} note="Chỉ kết luận khi đủ thời gian" icon={TrendingDown} tone="bg-violet-50 text-violet-700" />
    </div>

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 p-3 sm:p-4"><div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between"><div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">{VIEWS.map(([value, label, Icon]) => <button key={value} type="button" onClick={() => setView(value)} className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold ${view === value ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}><Icon size={15} /> {label}</button>)}</div><div className="w-full xl:w-80"><SearchField value={query} onChange={setQuery} placeholder="Tìm tên, mã hoặc phân loại" /></div></div></div>
      {view === "SLOW" && analysis.observedDays < 30 && <div className="m-4 rounded-xl border border-dashed border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-800">Chưa đủ 30 ngày để gọi một mặt hàng là chậm luân chuyển. FlowPOS sẽ tự bắt đầu phân loại khi có đủ thời gian quan sát.</div>}
      {rows.length === 0 ? <div className="p-10 text-center text-sm text-slate-500">Không có mặt hàng phù hợp với nhóm và nội dung tìm kiếm này.</div> : <>
        <div className="overflow-x-auto"><table className="w-full min-w-240 text-left text-sm"><thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="sticky left-0 z-10 min-w-64 bg-slate-50 px-4 py-3">Mặt hàng</th><th className="px-3 py-3 text-right">Đã bán</th><th className="px-3 py-3 text-right">Tồn</th><th className="px-3 py-3 text-right">Ngày có bán</th><th className="px-3 py-3 text-right">TB/ngày</th><th className="px-3 py-3 text-right">Dự kiến 7 ngày</th><th className="px-3 py-3 text-right">Đủ hàng</th><th className="px-3 py-3 text-right">Gợi ý nhập</th><th className="px-3 py-3 text-center">Tin cậy</th></tr></thead><tbody className="divide-y divide-slate-100">{rows.slice(0, visibleCount).map((item) => { const [label, tone] = confidenceLabel(item.confidence); return <tr key={item.id} className="hover:bg-slate-50/70"><td className="sticky left-0 z-5 bg-white px-4 py-3"><div className="flex items-start gap-2"><div className="min-w-0"><p className="font-extrabold text-slate-900">{item.name}</p><p className="mt-0.5 text-[11px] text-slate-400">{item.sku} · {item.category} · {item.unit}</p></div>{item.seasonalHint && <span title="Tên hoặc phân loại gợi ý đây có thể là hàng theo mùa" className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-50 px-2 py-1 text-[10px] font-extrabold text-sky-700"><CloudSun size={12} /> Mùa vụ?</span>}</div></td><td className="px-3 py-3 text-right font-extrabold text-blue-700">{quantity(item.unitsSold)}</td><td className={`px-3 py-3 text-right font-bold ${item.stock <= item.minStock ? "text-rose-600" : "text-slate-800"}`}>{quantity(item.stock)}</td><td className="px-3 py-3 text-right text-slate-600">{item.salesDays}/{item.observedDays}</td><td className="px-3 py-3 text-right text-slate-600">{quantity(item.dailyRate)}</td><td className="px-3 py-3 text-right font-semibold">{quantity(item.weeklyDemand)}</td><td className="px-3 py-3 text-right text-slate-600">{item.stockCoverDays === null ? "—" : `${quantity(item.stockCoverDays)} ngày`}</td><td className={`px-3 py-3 text-right font-extrabold ${item.needsReorder ? "text-amber-700" : "text-slate-400"}`}>{item.recommendedQuantity > 0 ? quantity(item.recommendedQuantity) : "—"}</td><td className="px-3 py-3 text-center"><span className={`rounded-full px-2 py-1 text-[10px] font-extrabold ${tone}`}>{label}</span></td></tr>; })}</tbody></table></div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-500"><span>Hiển thị {Math.min(visibleCount, rows.length)}/{rows.length} mặt hàng · Doanh thu kỳ: <strong className="text-slate-700">{money(analysis.summary.totalRevenue)}</strong></span>{visibleCount < rows.length && <button type="button" onClick={() => setVisibleCount((current) => current + 50)} className="rounded-lg border border-slate-200 px-3 py-2 font-extrabold text-blue-700">Xem thêm 50</button>}</div>
      </>}
    </section>
    <p className="px-1 text-xs leading-5 text-slate-500"><strong>Lưu ý:</strong> nhãn “Mùa vụ?” chỉ là gợi ý từ tên/phân loại (ví dụ quạt, áo mưa, máy sưởi). FlowPOS trì hoãn cảnh báo chậm luân chuyển của nhóm này đến khi có ít nhất 90 ngày dữ liệu. Số lượng gợi ý nhập không phải lệnh nhập bắt buộc.</p>
  </div>;
}
