import { Boxes, X } from "lucide-react";
import { money } from "../utils/format";
import { formatQuantity } from "../utils/units";

export default function ProductDetailsModal({ product, onClose }) {
  if (!product) return null;
  return <div className="fixed inset-0 z-60 grid place-items-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label={`Chi tiết ${product.name}`}>
    <article className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
      <header className="flex items-start gap-3"><span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><Boxes size={21} /></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-xl font-extrabold text-slate-950">{product.name}</h3><span className={`rounded-full px-2 py-1 text-[10px] font-extrabold ${product.isForSale === false ? "bg-slate-200 text-slate-600" : "bg-emerald-100 text-emerald-700"}`}>{product.isForSale === false ? "Ngừng kinh doanh" : "Đang kinh doanh"}</span></div><p className="mt-1 text-sm text-slate-500">{product.sku} · {product.category} · {product.unit}</p></div><button type="button" onClick={onClose} className="ml-auto shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={20} /></button></header>
      <div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-400">Giá niêm yết</p><p className="mt-1 font-extrabold">{product.listPrice ? money(product.listPrice) : "—"}</p></div><div className="rounded-xl bg-emerald-50 p-3"><p className="text-xs text-emerald-600">Giá nhập</p><p className="mt-1 font-extrabold text-emerald-800">{money(product.purchasePrice || 0)}</p></div><div className="rounded-xl bg-blue-50 p-3"><p className="text-xs text-blue-600">Giá bán</p><p className="mt-1 font-extrabold text-blue-800">{money(product.price)}</p></div></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-slate-200 p-4"><p className="text-xs text-slate-400">Tồn hiện tại</p><p className="mt-1 text-lg font-extrabold">{formatQuantity(product.stock)} {product.unit}</p><p className="mt-1 text-xs text-slate-500">Ngưỡng cảnh báo: {formatQuantity(product.minStock)} {product.unit}</p></div><div className="rounded-xl border border-slate-200 p-4"><p className="text-xs text-slate-400">Chiết khấu từ giá niêm yết</p><p className="mt-1 text-sm font-bold">Nhập: {product.purchaseDiscountPercent || 0}%</p><p className="mt-1 text-sm font-bold">Bán: {product.saleDiscountPercent || 0}%</p></div></div>
    </article>
  </div>;
}
