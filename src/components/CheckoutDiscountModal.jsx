import { ArrowDown, ArrowRight, ArrowUp, Tag, X } from "lucide-react";
import { useState } from "react";
import { money } from "../utils/format";
import { calculateCheckoutTotals } from "../utils/discounts";

const lineModes = [
  { value: "NONE", label: "Mặc định" },
  { value: "FINAL_PRICE", label: "Giá mới" },
  { value: "PERCENT", label: "%" },
  { value: "AMOUNT", label: "VND" },
];

const orderModes = [
  { value: "NONE", label: "Không" },
  { value: "PERCENT", label: "%" },
  { value: "AMOUNT", label: "VND" },
  { value: "FINAL_TOTAL", label: "Cần trả" },
];

function LinePriceControl({ item, line, value, onChange }) {
  const adjustment = value?.mode ? value : { mode: "NONE", direction: "DECREASE", reference: "SALE_PRICE", value: 0 };
  const set = (patch) => onChange({ ...adjustment, ...patch });
  const hasListPrice = Number(item.listPrice) > 0;
  const inputMax = adjustment.mode === "PERCENT" ? 1000 : 2_000_000_000;

  return <div className="mt-3 border-t border-slate-100 pt-3">
    <div className="grid gap-2 sm:grid-cols-[150px_1fr]">
      <select aria-label={`Giá tham chiếu ${item.name}`} value={adjustment.reference || "SALE_PRICE"} onChange={(event) => set({ reference: event.target.value })} className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700"><option value="SALE_PRICE">Theo giá bán</option>{hasListPrice && <option value="LIST_PRICE">Theo giá niêm yết</option>}</select>
      <div className="grid grid-cols-4 rounded-xl bg-slate-100 p-1">{lineModes.map((choice) => <button key={choice.value} type="button" onClick={() => set({ mode: choice.value, direction: "DECREASE", value: 0 })} className={`rounded-lg px-1 py-2 text-[11px] font-extrabold ${adjustment.mode === choice.value ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>{choice.label}</button>)}</div>
    </div>

    {adjustment.mode !== "NONE" && <div className="mt-2 grid gap-2 sm:grid-cols-[150px_1fr]">
      {adjustment.mode === "FINAL_PRICE" ? <div className="hidden sm:block" /> : <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1"><button type="button" onClick={() => set({ direction: "DECREASE" })} className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-extrabold ${adjustment.direction !== "INCREASE" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500"}`}><ArrowDown size={14} /> Giảm</button><button type="button" onClick={() => set({ direction: "INCREASE" })} className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-extrabold ${adjustment.direction === "INCREASE" ? "bg-white text-rose-700 shadow-sm" : "text-slate-500"}`}><ArrowUp size={14} /> Tăng</button></div>}
      <label className="relative block"><span className="sr-only">Giá trị điều chỉnh {item.name}</span><input type="number" inputMode="numeric" min="0" max={inputMax} step="1" value={adjustment.value ?? 0} onFocus={(event) => event.currentTarget.select()} onChange={(event) => set({ value: event.target.value })} className="h-10 w-full rounded-xl border border-slate-200 px-3 pr-14 text-sm font-extrabold outline-none focus:border-blue-400" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-slate-400">{adjustment.mode === "PERCENT" ? "%" : "đ"}</span></label>
    </div>}

    {adjustment.mode !== "NONE" && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"><span className="text-slate-500">Giá tham chiếu <strong className="text-slate-700">{money(line.referencePrice)}</strong></span><span className={`font-extrabold ${line.isDecrease ? "text-emerald-700" : line.isIncrease ? "text-rose-700" : "text-slate-600"}`}>{line.isDecrease ? "Giảm" : line.isIncrease ? "Tăng" : "Không đổi"} {line.priceDifference ? money(Math.abs(line.priceDifference)) : ""} → {money(line.finalUnitPrice)}</span></div>}
  </div>;
}

function OrderDiscountControl({ type, value, base, onChange }) {
  return <div className="mt-3 border-t border-slate-100 pt-3"><div className="grid grid-cols-4 rounded-xl bg-slate-100 p-1">{orderModes.map((choice) => <button key={choice.value} type="button" onClick={() => onChange(choice.value, choice.value === "FINAL_TOTAL" ? base : 0)} className={`rounded-lg px-1 py-2 text-[11px] font-extrabold ${type === choice.value ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>{choice.label}</button>)}</div>{type !== "NONE" && <label className="relative mt-2 block"><span className="sr-only">{type === "FINAL_TOTAL" ? "Số tiền khách cần trả" : "Giá trị chiết khấu hóa đơn"}</span><input type="number" inputMode="numeric" min="0" max={type === "PERCENT" ? 100 : base} step="1" value={value} onFocus={(event) => event.currentTarget.select()} onChange={(event) => onChange(type, event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 px-3 pr-12 text-sm font-extrabold outline-none focus:border-blue-400" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">{type === "PERCENT" ? "%" : "đ"}</span></label>}</div>;
}

export default function CheckoutDiscountModal({ cart, itemDiscounts, onItemDiscountsChange, discountType, discountValue, onOrderDiscountChange, onClose, onContinue }) {
  const [expandedLines, setExpandedLines] = useState({});
  const [orderDiscountOpen, setOrderDiscountOpen] = useState(false);
  const totals = calculateCheckoutTotals(cart, itemDiscounts, discountType, discountValue);
  const updateLine = (id, adjustment) => onItemDiscountsChange((current) => ({ ...current, [id]: adjustment }));
  const toggleLine = (id) => setExpandedLines((current) => ({ ...current, [id]: !current[id] }));

  return <div className="fixed inset-0 z-60 flex bg-slate-950/55 sm:items-center sm:justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Kiểm tra và điều chỉnh giá">
    <section className="flex h-full w-full flex-col overflow-hidden bg-slate-50 sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:max-w-3xl sm:rounded-3xl sm:shadow-2xl">
      <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-4 sm:px-6"><div className="min-w-0"><div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wide text-blue-600"><span>1. Giỏ hàng</span><span className="text-slate-300">›</span><span>2. Chiết khấu</span><span className="text-slate-300">›</span><span className="text-slate-400">3. Thanh toán</span></div><h2 className="mt-1 truncate text-lg font-black text-slate-950 sm:text-xl">Kiểm tra & chiết khấu</h2></div><button type="button" aria-label="Đóng" onClick={onClose} className="ml-3 shrink-0 rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={21} /></button></header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-6">
        <div className="space-y-2">{totals.lines.map((line) => <article key={line.id} className={`rounded-2xl border bg-white px-3 py-3 shadow-sm ${line.isDecrease ? "border-emerald-200" : line.isIncrease ? "border-rose-200" : "border-slate-200"}`}><div className="flex items-center gap-3"><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold text-slate-900">{line.name}</h3><p className="mt-0.5 text-xs text-slate-500">{line.quantity} {line.unit} × {money(line.finalUnitPrice)}{line.isDecrease && <span className="font-bold text-emerald-700"> · Giảm {money(line.discountAmount)}</span>}{line.isIncrease && <span className="font-bold text-rose-700"> · Tăng {money(line.priceDifference)}/đv</span>}</p></div><strong className="shrink-0 text-sm text-slate-900">{money(line.subtotal)}</strong><button type="button" title="Điều chỉnh giá mặt hàng" aria-label={`Chiết khấu mặt hàng ${line.name}`} aria-expanded={Boolean(expandedLines[line.id])} onClick={() => toggleLine(line.id)} className={`grid size-9 shrink-0 place-items-center rounded-xl border transition ${expandedLines[line.id] || line.priceDifference !== 0 ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}><Tag size={17} /></button></div>{expandedLines[line.id] && <LinePriceControl item={cart.find((item) => item.id === line.id) || line} line={line} value={itemDiscounts[line.id]} onChange={(adjustment) => updateLine(line.id, adjustment)} />}</article>)}</div>

        <section className={`mt-3 rounded-2xl border bg-white px-3 py-3 shadow-sm ${totals.orderDiscountAmount > 0 ? "border-emerald-200" : "border-blue-100"}`}><div className="flex items-center gap-3"><div className="min-w-0 flex-1"><h3 className="text-sm font-extrabold text-slate-900">Chiết khấu toàn hóa đơn</h3><p className="mt-0.5 truncate text-xs text-slate-500">{totals.orderDiscountAmount > 0 ? `Đã giảm ${money(totals.orderDiscountAmount)}` : "Chưa áp dụng"}</p></div>{totals.orderDiscountAmount > 0 && <strong className="shrink-0 text-sm text-emerald-700">-{money(totals.orderDiscountAmount)}</strong>}<button type="button" title="Chiết khấu toàn hóa đơn" aria-label="Chiết khấu toàn hóa đơn" aria-expanded={orderDiscountOpen} onClick={() => setOrderDiscountOpen((value) => !value)} className={`grid size-9 shrink-0 place-items-center rounded-xl border transition ${orderDiscountOpen || totals.orderDiscountAmount > 0 ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}><Tag size={17} /></button></div>{orderDiscountOpen && <OrderDiscountControl type={discountType} value={discountValue} base={totals.subtotal} onChange={onOrderDiscountChange} />}</section>
      </div>

      <footer className="shrink-0 border-t border-slate-200 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pb-5"><div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4"><span className="text-slate-500">Tiền hàng</span><strong className="text-right">{money(totals.grossSubtotal)}</strong><span className="text-slate-500 sm:order-3">Tổng được giảm</span><strong className="text-right text-emerald-700 sm:order-4">-{money(totals.itemDiscountAmount + totals.orderDiscountAmount)}</strong></div><div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-sm font-bold text-slate-600">Khách cần trả</span><strong className="text-xl font-black text-blue-700 sm:text-2xl">{money(totals.total)}</strong></div><div className="mt-3 grid grid-cols-[auto_1fr] gap-2"><button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-extrabold text-slate-700">Quay lại</button><button type="button" onClick={onContinue} className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-amber-500/20">Tiếp tục thanh toán <ArrowRight size={17} /></button></div></footer>
    </section>
  </div>;
}
