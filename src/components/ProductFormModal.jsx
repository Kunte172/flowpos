import { Loader2, PackagePlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { calculateProductPricing } from "../utils/pricing";
import { findSupplier } from "../utils/inventorySuggestions";

const EMPTY_PRODUCT = {
  sku: "",
  name: "",
  category: "",
  unit: "cái",
  supplierName: "",
  supplierPhone: "",
  listPrice: "",
  purchaseDiscountPercent: 0,
  purchasePrice: 0,
  saleDiscountPercent: 0,
  price: 0,
  stock: 0,
  minStock: 0,
  isForSale: true,
};

export default function ProductFormModal({ product, suggestions, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setForm(product ? {
      sku: product.sku,
      name: product.name,
      category: product.category,
      unit: product.unit,
      supplierName: product.supplierName || "",
      supplierPhone: product.supplierPhone || "",
      listPrice: product.listPrice || "",
      purchaseDiscountPercent: product.purchaseDiscountPercent || 0,
      purchasePrice: product.purchasePrice || 0,
      saleDiscountPercent: product.saleDiscountPercent || 0,
      price: product.price,
      stock: product.stock,
      minStock: product.minStock,
      isForSale: product.isForSale !== false,
    } : EMPTY_PRODUCT);
  }, [product]);

  const change = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const changeSupplier = (value) => {
    const matched = findSupplier(suggestions.suppliers, value);
    setForm((current) => ({
      ...current,
      supplierName: value,
      supplierPhone: matched?.phone || current.supplierPhone,
    }));
  };
  const calculated = calculateProductPricing(form);
  const usesListPrice = Number(form.listPrice) > 0;

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave({
        ...form,
        sku: form.sku.trim().toUpperCase(),
        name: form.name.trim(),
        category: form.category.trim(),
        unit: form.unit.trim(),
        supplierName: form.supplierName.trim(),
        supplierPhone: form.supplierPhone.trim(),
        listPrice: usesListPrice ? Number(form.listPrice) : null,
        purchaseDiscountPercent: usesListPrice ? Number(form.purchaseDiscountPercent) : 0,
        purchasePrice: calculated.purchasePrice,
        saleDiscountPercent: usesListPrice ? Number(form.saleDiscountPercent) : 0,
        price: calculated.price,
        stock: Number(form.stock),
        minStock: Number(form.minStock),
        isForSale: form.isForSale,
      });
      onClose();
    } catch (requestError) {
      setError(requestError.message || "Không lưu được sản phẩm.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4" role="dialog" aria-modal="true" aria-label={product ? "Sửa sản phẩm" : "Thêm sản phẩm"}>
      <form onSubmit={submit} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><PackagePlus size={22} /></span>
          <div><h3 className="text-xl font-extrabold text-slate-950">{product ? "Sửa sản phẩm" : "Thêm sản phẩm"}</h3><p className="mt-1 text-sm text-slate-500">Điền các thông tin cần thiết để quản lý và cảnh báo tồn kho.</p></div>
          <button type="button" onClick={onClose} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Đóng"><X size={20} /></button>
        </div>

        {error && <div role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700">Mã sản phẩm (SKU)<input required minLength={2} maxLength={40} value={form.sku} onChange={(e) => change("sku", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 uppercase" placeholder="VD: PVC-021" /></label>
          <label className="text-sm font-semibold text-slate-700">Tên sản phẩm<input required minLength={2} maxLength={160} value={form.name} onChange={(e) => change("name", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" /></label>
          <label className="text-sm font-semibold text-slate-700">Nhóm sản phẩm<input list="product-category-suggestions" required minLength={2} maxLength={80} value={form.category} onChange={(e) => change("category", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="Chọn hoặc nhập nhóm mới" /></label>
          <label className="text-sm font-semibold text-slate-700">Đơn vị<input list="product-unit-suggestions" required maxLength={30} value={form.unit} onChange={(e) => change("unit", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="Chọn hoặc nhập đơn vị mới" /></label>
          <label className="text-sm font-semibold text-slate-700">Nhà phân phối <span className="font-normal text-slate-400">(không bắt buộc)</span><input list="product-supplier-suggestions" maxLength={160} value={form.supplierName === "Chưa cập nhật" ? "" : form.supplierName} onChange={(e) => changeSupplier(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="Chọn, nhập mới hoặc để trống" /></label>
          <label className="text-sm font-semibold text-slate-700">Điện thoại nhà phân phối<input maxLength={30} value={form.supplierPhone} onChange={(e) => change("supplierPhone", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="Không bắt buộc" /></label>
          <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Giá niêm yết <span className="font-normal text-slate-400">(không bắt buộc)</span><input type="number" min="1" max="2000000000" step="1" value={form.listPrice} onChange={(e) => change("listPrice", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="Để trống nếu nhập giá nhập/bán trực tiếp" /></label>
          <label className="text-sm font-semibold text-slate-700">Chiết khấu giá nhập (%)<input disabled={!usesListPrice} required={usesListPrice} type="number" min="0" max="100" step="0.01" value={form.purchaseDiscountPercent} onChange={(e) => change("purchaseDiscountPercent", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 disabled:bg-slate-100" /></label>
          <label className="text-sm font-semibold text-slate-700">Giá nhập<input required type="number" min="0" max="2000000000" step="1" readOnly={usesListPrice} value={usesListPrice ? calculated.purchasePrice : form.purchasePrice} onChange={(e) => change("purchasePrice", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 read-only:bg-emerald-50" /></label>
          <label className="text-sm font-semibold text-slate-700">Chiết khấu giá bán (%)<input disabled={!usesListPrice} required={usesListPrice} type="number" min="0" max="100" step="0.01" value={form.saleDiscountPercent} onChange={(e) => change("saleDiscountPercent", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 disabled:bg-slate-100" /></label>
          <label className="text-sm font-semibold text-slate-700">Giá bán<input required type="number" min="0" max="2000000000" step="1" readOnly={usesListPrice} value={usesListPrice ? calculated.price : form.price} onChange={(e) => change("price", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 read-only:bg-blue-50" /></label>
          <label className="text-sm font-semibold text-slate-700">Tồn kho<input required type="number" min="0" max="10000000" step="1" value={form.stock} onChange={(e) => change("stock", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" /></label>
          <label className="text-sm font-semibold text-slate-700">Tồn tối thiểu<input required type="number" min="0" max="10000000" step="1" value={form.minStock} onChange={(e) => change("minStock", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" /></label>
          <label className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-700 sm:col-span-2"><span className="flex items-start gap-3"><input type="checkbox" checked={form.isForSale} onChange={(event) => change("isForSale", event.target.checked)} className="mt-0.5 size-5 rounded border-slate-300 text-blue-600" /><span><span className="block font-extrabold text-slate-900">Đang kinh doanh</span><span className="mt-1 block text-xs font-normal text-slate-500">Bỏ chọn để ngừng bán. Sản phẩm vẫn được giữ trong kho, báo cáo và lịch sử hóa đơn nhưng sẽ ẩn khỏi màn hình Bán hàng.</span></span></span></label>
        </div>

        <datalist id="product-category-suggestions">{suggestions.categories.map((value) => <option key={value} value={value} />)}</datalist>
        <datalist id="product-unit-suggestions">{suggestions.units.map((value) => <option key={value} value={value} />)}</datalist>
        <datalist id="product-supplier-suggestions">{suggestions.suppliers.map((supplier) => <option key={supplier.name} value={supplier.name}>{supplier.phone}</option>)}</datalist>

        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Hủy</button>
          <button disabled={saving} className="inline-flex min-w-32 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving && <Loader2 size={17} className="animate-spin" />}{product ? "Lưu thay đổi" : "Thêm sản phẩm"}</button>
        </div>
      </form>
    </div>
  );
}
