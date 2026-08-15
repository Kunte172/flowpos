import { ArrowDownToLine, ArrowUpFromLine, Loader2, X } from "lucide-react";
import { useState } from "react";
import { money } from "../utils/format";

export default function StockMovementModal({ product, onClose, onSave }) {
  const [type, setType] = useState("IN");
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(product.purchasePrice || 0);
  const [supplierName, setSupplierName] = useState(product.supplierName === "Chưa cập nhật" ? "" : (product.supplierName || ""));
  const [supplierPhone, setSupplierPhone] = useState(product.supplierPhone || "");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave({
        productId: product.id,
        type,
        quantity: Number(quantity),
        unitPrice: type === "IN" ? Number(unitPrice) : product.purchasePrice || 0,
        supplierName: type === "IN" ? supplierName.trim() : product.supplierName,
        supplierPhone: type === "IN" ? supplierPhone.trim() : product.supplierPhone,
        note: note.trim(),
      });
      onClose();
    } catch (requestError) {
      setError(requestError.message || "Không ghi được giao dịch kho.");
    } finally {
      setSaving(false);
    }
  };

  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" role="dialog" aria-modal="true" aria-label="Nhập xuất kho">
    <form onSubmit={submit} className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
      <div className="flex items-start gap-3">
        <span className={`grid size-11 place-items-center rounded-xl ${type === "IN" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{type === "IN" ? <ArrowDownToLine size={22} /> : <ArrowUpFromLine size={22} />}</span>
        <div><h3 className="text-xl font-extrabold text-slate-950">Nhập / xuất kho</h3><p className="mt-1 text-sm text-slate-500">{product.name} · hiện còn {product.stock} {product.unit}</p></div>
        <button type="button" onClick={onClose} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Đóng"><X size={20} /></button>
      </div>

      <div className="mt-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
        <button type="button" onClick={() => setType("IN")} className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold ${type === "IN" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-500"}`}><ArrowDownToLine size={17} /> Nhập kho</button>
        <button type="button" onClick={() => setType("OUT")} className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold ${type === "OUT" ? "bg-white text-amber-700 shadow-sm" : "text-slate-500"}`}><ArrowUpFromLine size={17} /> Xuất kho</button>
      </div>

      {error && <div role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700">Số lượng<input required type="number" min="1" max={type === "OUT" ? product.stock : 1000000} step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" /></label>
        {type === "IN" ? <label className="text-sm font-semibold text-slate-700">Giá nhập / {product.unit}<input required type="number" min="0" max="2000000000" step="1" value={unitPrice} onChange={(event) => setUnitPrice(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" /></label> : <div className="rounded-xl bg-slate-50 px-4 py-3"><p className="text-xs font-semibold text-slate-400">Giá vốn đang lưu</p><p className="mt-1 font-extrabold text-slate-800">{money(product.purchasePrice || 0)}</p></div>}
        {type === "IN" && <>
          <label className="text-sm font-semibold text-slate-700">Nhà phân phối<input required minLength="2" maxLength="160" value={supplierName} onChange={(event) => setSupplierName(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="Tên công ty hoặc đại lý" /></label>
          <label className="text-sm font-semibold text-slate-700">Điện thoại nhà phân phối<input maxLength="30" value={supplierPhone} onChange={(event) => setSupplierPhone(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="Không bắt buộc" /></label>
        </>}
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Ghi chú<textarea maxLength="500" rows="3" value={note} onChange={(event) => setNote(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 p-3" placeholder={type === "IN" ? "Số phiếu nhập, lô hàng..." : "Lý do xuất kho, công trình nhận..."} /></label>
      </div>

      {type === "OUT" && product.stock === 0 && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">Sản phẩm đang hết hàng, chưa thể xuất kho.</p>}

      <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Hủy</button>
        <button disabled={saving || (type === "OUT" && product.stock === 0)} className={`inline-flex min-w-32 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50 ${type === "IN" ? "bg-emerald-600" : "bg-amber-600"}`}>{saving && <Loader2 size={17} className="animate-spin" />}{type === "IN" ? "Xác nhận nhập" : "Xác nhận xuất"}</button>
      </div>
    </form>
  </div>;
}
