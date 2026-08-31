import { ArrowRight, Tag, X } from "lucide-react";
import { useState } from "react";
import { money } from "../utils/format";
import { calculateCheckoutTotals } from "../utils/discounts";

const choices = [
  { value: "NONE", label: "Không" },
  { value: "PERCENT", label: "%" },
  { value: "AMOUNT", label: "VNĐ" },
];

function DiscountControl({ type, value, base, onChange, compact = false }) {
  return <div className={compact ? "mt-3" : "mt-4"}>
    <div className="grid grid-cols-3 rounded-xl bg-slate-100 p-1">
      {choices.map((choice) => <button key={choice.value} type="button" onClick={() => onChange(choice.value, 0)} className={`rounded-lg px-2 py-2 text-xs font-extrabold ${type === choice.value ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>{choice.label}</button>)}
    </div>
    {type !== "NONE" && <label className="relative mt-2 block">
      <span className="sr-only">Giá trị chiết khấu</span>
      <input autoFocus={false} type="number" inputMode="numeric" min="0" max={type === "PERCENT" ? 100 : base} step="1" value={value} onChange={(event) => onChange(type, event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 px-3 pr-12 text-sm font-bold outline-none focus:border-blue-400" />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">{type === "PERCENT" ? "%" : "đ"}</span>
    </label>}
  </div>;
}

export default function CheckoutDiscountModal({ cart, itemDiscounts, onItemDiscountsChange, discountType, discountValue, onOrderDiscountChange, onClose, onContinue }) {
  const [expandedLines, setExpandedLines] = useState({});
  const [orderDiscountOpen, setOrderDiscountOpen] = useState(false);
  const totals = calculateCheckoutTotals(cart, itemDiscounts, discountType, discountValue);
  const updateLine = (id, type, value) => onItemDiscountsChange((current) => ({ ...current, [id]: { discountType: type, discountValue: value } }));
  const toggleLine = (id) => setExpandedLines((current) => ({ ...current, [id]: !current[id] }));

  return <div className="fixed inset-0 z-60 flex bg-slate-950/55 sm:items-center sm:justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Kiểm tra và chiết khấu">
    <section className="flex h-full w-full flex-col overflow-hidden bg-slate-50 sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:max-w-3xl sm:rounded-3xl sm:shadow-2xl">
      <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-4 sm:px-6">
        <div className="min-w-0"><div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wide text-blue-600"><span>1. Giỏ hàng</span><span className="text-slate-300">›</span><span>2. Chiết khấu</span><span className="text-slate-300">›</span><span className="text-slate-400">3. Thanh toán</span></div><h2 className="mt-1 truncate text-lg font-black text-slate-950 sm:text-xl">Kiểm tra & chiết khấu</h2></div>
        <button type="button" aria-label="Đóng" onClick={onClose} className="ml-3 shrink-0 rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={21} /></button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-6">
        <div className="space-y-2">
          {totals.lines.map((line) => <article key={line.id} className={`rounded-2xl border bg-white px-3 py-3 shadow-sm ${line.discountAmount > 0 ? "border-emerald-200" : "border-slate-200"}`}>
            <div className="flex items-center gap-3"><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold text-slate-900">{line.name}</h3><p className="mt-0.5 text-xs text-slate-500">{line.quantity} × {money(line.price)}{line.discountAmount > 0 && <span className="font-bold text-emerald-700"> · Giảm {money(line.discountAmount)}</span>}</p></div><strong className={`shrink-0 text-sm ${line.discountAmount > 0 ? "text-blue-700" : "text-slate-900"}`}>{money(line.subtotal)}</strong><button type="button" title="Chiết khấu mặt hàng" aria-label={`Chiết khấu ${line.name}`} aria-expanded={Boolean(expandedLines[line.id])} onClick={() => toggleLine(line.id)} className={`grid size-9 shrink-0 place-items-center rounded-xl border transition ${expandedLines[line.id] || line.discountAmount > 0 ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}><Tag size={17} /></button></div>
            {expandedLines[line.id] && <div className="mt-3 border-t border-slate-100 pt-3"><DiscountControl compact type={line.discountType} value={line.discountValue} base={line.grossSubtotal} onChange={(type, value) => updateLine(line.id, type, value)} /></div>}
          </article>)}
        </div>

        <section className={`mt-3 rounded-2xl border bg-white px-3 py-3 shadow-sm ${totals.orderDiscountAmount > 0 ? "border-emerald-200" : "border-blue-100"}`}>
          <div className="flex items-center gap-3"><div className="min-w-0 flex-1"><h3 className="text-sm font-extrabold text-slate-900">Chiết khấu toàn hóa đơn</h3><p className="mt-0.5 truncate text-xs text-slate-500">{totals.orderDiscountAmount > 0 ? `Đã giảm ${money(totals.orderDiscountAmount)}` : "Chưa áp dụng"}</p></div>{totals.orderDiscountAmount > 0 && <strong className="shrink-0 text-sm text-emerald-700">-{money(totals.orderDiscountAmount)}</strong>}<button type="button" title="Chiết khấu toàn hóa đơn" aria-label="Chiết khấu toàn hóa đơn" aria-expanded={orderDiscountOpen} onClick={() => setOrderDiscountOpen((value) => !value)} className={`grid size-9 shrink-0 place-items-center rounded-xl border transition ${orderDiscountOpen || totals.orderDiscountAmount > 0 ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}><Tag size={17} /></button></div>
          {orderDiscountOpen && <div className="mt-3 border-t border-slate-100 pt-3"><DiscountControl compact type={discountType} value={discountValue} base={totals.subtotal} onChange={onOrderDiscountChange} /></div>}
        </section>
      </div>

      <footer className="shrink-0 border-t border-slate-200 bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pb-5">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
          <span className="text-slate-500">Tiền hàng</span><strong className="text-right">{money(totals.grossSubtotal)}</strong>
          <span className="text-slate-500 sm:order-3">Tổng được giảm</span><strong className="text-right text-emerald-700 sm:order-4">-{money(totals.itemDiscountAmount + totals.orderDiscountAmount)}</strong>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3"><span className="text-sm font-bold text-slate-600">Khách cần trả</span><strong className="text-xl font-black text-blue-700 sm:text-2xl">{money(totals.total)}</strong></div>
        <div className="mt-3 grid grid-cols-[auto_1fr] gap-2"><button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-extrabold text-slate-700">Quay lại</button><button type="button" onClick={onContinue} className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-amber-500/20">Tiếp tục thanh toán <ArrowRight size={17} /></button></div>
      </footer>
    </section>
  </div>;
}
