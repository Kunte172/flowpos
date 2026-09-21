import { Loader2, PackagePlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { calculateProductPricing } from "../utils/pricing";

const EMPTY_PRODUCT = {
  sku: "",
  name: "",
  category: "",
  unit: "Cái",
  secondaryUnit: "",
  conversionFactor: "",
  supplierName: "",
  supplierPhone: "",
  listPrice: "",
  purchaseDiscountPercent: "",
  purchasePrice: "",
  saleDiscountPercent: null,
  price: "",
  stock: "",
  minStock: "",
  isForSale: true,
};

export default function ProductFormModal({ product, suggestions, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const storedSaleDiscount = product?.saleDiscountPercent || 0;
    const calculatedStoredSalePrice = product?.listPrice
      ? Math.round(product.listPrice * (1 - storedSaleDiscount / 100))
      : null;
    setForm(product ? {
      sku: product.sku,
      name: product.name,
      category: product.category,
      unit: product.unit,
      secondaryUnit: product.secondaryUnit || "",
      conversionFactor: product.conversionFactor || "",
      supplierName: product.supplierName || "",
      supplierPhone: product.supplierPhone || "",
      listPrice: product.listPrice || "",
      purchaseDiscountPercent: product.purchaseDiscountPercent || 0,
      purchasePrice: product.purchasePrice || 0,
      saleDiscountPercent: calculatedStoredSalePrice === product.price ? storedSaleDiscount : null,
      price: product.price,
      stock: product.stock,
      minStock: product.minStock,
      isForSale: product.isForSale !== false,
    } : EMPTY_PRODUCT);
  }, [product]);

  const change = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const calculated = calculateProductPricing(form);
  const usesListPrice = Number(form.listPrice) > 0;
  const usesSaleDiscount = usesListPrice && form.saleDiscountPercent !== null;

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
        secondaryUnit: form.secondaryUnit.trim() || null,
        conversionFactor: form.secondaryUnit.trim() ? Number(form.conversionFactor) : null,
        supplierName: form.supplierName.trim(),
        supplierPhone: form.supplierPhone.trim(),
        listPrice: usesListPrice ? Number(form.listPrice) : null,
        purchaseDiscountPercent: usesListPrice ? Number(form.purchaseDiscountPercent) : 0,
        purchasePrice: calculated.purchasePrice,
        saleDiscountPercent: usesSaleDiscount ? Number(form.saleDiscountPercent) : null,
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
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-2 sm:p-4" role="dialog" aria-modal="true" aria-label={product ? "Sửa sản phẩm" : "Thêm sản phẩm"}>
      <form onSubmit={submit} className="max-h-[calc(100dvh-1rem)] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:max-h-[92dvh] sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><PackagePlus size={22} /></span>
          <div><h3 className="text-xl font-extrabold text-slate-950">{product ? "Sửa sản phẩm" : "Thêm sản phẩm"}</h3><p className="mt-1 text-sm text-slate-500">Điền các thông tin cần thiết để quản lý và cảnh báo tồn kho.</p></div>
          <button type="button" onClick={onClose} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Đóng"><X size={20} /></button>
        </div>

        {error && <div role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-slate-700">Mã sản phẩm (SKU) <span className="font-normal text-slate-400">(không bắt buộc)</span><input maxLength={40} value={form.sku} onChange={(e) => change("sku", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 uppercase" placeholder="Tự động: SP000001" /></label>
          <label className="text-sm font-semibold text-slate-700">Tên sản phẩm<input required minLength={2} maxLength={160} value={form.name} onChange={(e) => change("name", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" /></label>
          <label className="text-sm font-semibold text-slate-700">Nhóm sản phẩm<input list="product-category-suggestions" required minLength={2} maxLength={80} value={form.category} onChange={(e) => change("category", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="Chọn hoặc nhập nhóm mới" /></label>
          <label className="text-sm font-semibold text-slate-700">Đơn vị chính <span className="font-normal text-slate-400">(tồn kho và giá)</span><input list="product-unit-suggestions" required maxLength={30} value={form.unit} onChange={(e) => change("unit", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="Ví dụ: Cây" /></label>
          <div className="grid gap-3 rounded-xl border border-blue-100 bg-blue-50 p-3 sm:col-span-2 sm:grid-cols-2"><label className="text-sm font-semibold text-blue-900">Đơn vị bán quy đổi <span className="font-normal text-blue-500">(không bắt buộc)</span><input list="product-unit-suggestions" maxLength={30} value={form.secondaryUnit} onChange={(e) => { change("secondaryUnit", e.target.value); if (!e.target.value) change("conversionFactor", ""); }} className="mt-1.5 h-11 w-full rounded-xl border border-blue-200 bg-white px-3" placeholder="Ví dụ: Mét" /></label><label className="text-sm font-semibold text-blue-900">{form.secondaryUnit ? `1 ${form.unit || "đơn vị chính"} bằng bao nhiêu ${form.secondaryUnit}?` : "Hệ số quy đổi"}<input required={Boolean(form.secondaryUnit)} disabled={!form.secondaryUnit} type="number" min="0.001" max="1000000" step="0.001" value={form.conversionFactor} onChange={(e) => change("conversionFactor", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-blue-200 bg-white px-3 disabled:bg-slate-100" placeholder="Ví dụ: 4" /></label><p className="text-xs leading-5 text-blue-700 sm:col-span-2">Ví dụ: đơn vị chính là Cây, đơn vị quy đổi là Mét và hệ số là 4. Khi bán 4,5 mét, kho tự trừ 1,125 cây.</p></div>
          <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Giá niêm yết <span className="font-normal text-slate-400">(không bắt buộc)</span><input type="number" min="1" max="2000000000" step="1" value={form.listPrice} onChange={(e) => change("listPrice", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="Để trống nếu nhập giá nhập/bán trực tiếp" /></label>
          <label className="text-sm font-semibold text-slate-700">Chiết khấu giá nhập (%)<input disabled={!usesListPrice} required={usesListPrice} type="number" min="0" max="100" step="0.01" value={form.purchaseDiscountPercent} onChange={(e) => change("purchaseDiscountPercent", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 disabled:bg-slate-100" placeholder="0" /></label>
          <label className="text-sm font-semibold text-slate-700">Giá nhập<input required type="number" min="0" max="2000000000" step="1" readOnly={usesListPrice} value={usesListPrice ? calculated.purchasePrice : form.purchasePrice} onChange={(e) => change("purchasePrice", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 read-only:bg-emerald-50" placeholder="0" /></label>
          <label className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-700 sm:col-span-2"><span className="flex items-center gap-3"><input type="checkbox" disabled={!usesListPrice} checked={usesSaleDiscount} onChange={(event) => change("saleDiscountPercent", event.target.checked ? "" : null)} className="size-5 rounded border-slate-300 text-blue-600 disabled:opacity-40" /><span><strong className="block text-slate-900">Tính giá bán theo giá niêm yết</strong><span className="text-xs font-normal text-slate-500">Tắt lựa chọn này để nhập giá bán thủ công, độc lập với chiết khấu giá nhập.</span></span></span></label>
          <label className="text-sm font-semibold text-slate-700">Chiết khấu giá bán (%)<input disabled={!usesSaleDiscount} required={usesSaleDiscount} type="number" min="0" max="100" step="0.01" value={form.saleDiscountPercent ?? ""} onChange={(e) => change("saleDiscountPercent", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 disabled:bg-slate-100" placeholder="0" /></label>
          <label className="text-sm font-semibold text-slate-700">Giá bán / {form.unit || "đơn vị chính"}<input required type="number" min="0" max="2000000000" step="1" readOnly={usesSaleDiscount} value={usesSaleDiscount ? calculated.price : form.price} onChange={(e) => change("price", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 read-only:bg-blue-50" placeholder="0" /></label>
          <label className="text-sm font-semibold text-slate-700">Tồn kho ({form.unit || "đơn vị chính"})<input required type="number" min="0" max="10000000" step="0.001" value={form.stock} onChange={(e) => change("stock", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="0" /></label>
          <label className="text-sm font-semibold text-slate-700">Tồn tối thiểu ({form.unit || "đơn vị chính"})<input required type="number" min="0" max="10000000" step="0.001" value={form.minStock} onChange={(e) => change("minStock", e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3" placeholder="0" /></label>
          <label className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-700 sm:col-span-2"><span className="flex items-start gap-3"><input type="checkbox" checked={form.isForSale} onChange={(event) => change("isForSale", event.target.checked)} className="mt-0.5 size-5 rounded border-slate-300 text-blue-600" /><span><span className="block font-extrabold text-slate-900">Đang kinh doanh</span><span className="mt-1 block text-xs font-normal text-slate-500">Bỏ chọn để ngừng bán. Sản phẩm vẫn được giữ trong kho, báo cáo và lịch sử hóa đơn nhưng sẽ ẩn khỏi màn hình Bán hàng.</span></span></span></label>
        </div>

        <datalist id="product-category-suggestions">{suggestions.categories.map((value) => <option key={value} value={value} />)}</datalist>
        <datalist id="product-unit-suggestions">{suggestions.units.map((value) => <option key={value} value={value} />)}</datalist>

        <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Hủy</button>
          <button disabled={saving} className="inline-flex min-w-32 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving && <Loader2 size={17} className="animate-spin" />}{product ? "Lưu thay đổi" : "Thêm sản phẩm"}</button>
        </div>
      </form>
    </div>
  );
}
