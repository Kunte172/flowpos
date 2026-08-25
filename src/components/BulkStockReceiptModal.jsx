import { Boxes, Loader2, Minus, PackagePlus, Plus, Search, Trash2, X } from "lucide-react";
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { money } from "../utils/format";
import { calculateProductPricing } from "../utils/pricing";
import { buildInventorySuggestions, findSupplier } from "../utils/inventorySuggestions";

let sequence = 0;
const blankProduct = { sku: "", name: "", category: "", unit: "cái", supplierName: "", supplierPhone: "", listPrice: "", purchaseDiscountPercent: 0, purchasePrice: 0, saleDiscountPercent: 0, price: 0, minStock: 0 };

function createRequestKey() {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  return `stock-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function lineFromProduct(product) {
  sequence += 1;
  return {
    rowId: `receipt-${sequence}`,
    productId: product.id || "",
    sku: product.sku,
    name: product.name,
    category: product.category,
    unit: product.unit,
    supplierName: product.supplierName === "Chưa cập nhật" ? "" : product.supplierName || "",
    supplierPhone: product.supplierPhone || "",
    listPrice: product.listPrice || "",
    purchaseDiscountPercent: product.purchaseDiscountPercent || 0,
    purchasePrice: product.purchasePrice || 0,
    saleDiscountPercent: product.saleDiscountPercent || 0,
    price: product.price || 0,
    minStock: product.minStock || 0,
    quantity: 1,
  };
}

function detailMessage(error) {
  if (Array.isArray(error.details) && error.details.length) {
    return error.details.slice(0, 4).map((issue) => `${issue.path ? `${issue.path}: ` : ""}${issue.message}`).join(" · ");
  }
  if (error.details && typeof error.details === "object") {
    const messages = Object.values(error.details).flat().filter(Boolean);
    if (messages.length) return messages.slice(0, 4).join(" · ");
  }
  return error.message || "Không nhập được hàng vào kho.";
}

const StockProductGrid = memo(function StockProductGrid({ products, onAdd }) {
  const [visibleCount, setVisibleCount] = useState(40);
  useEffect(() => { setVisibleCount(40); }, [products]);
  const visibleProducts = products.slice(0, visibleCount);
  return <><div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">{visibleProducts.map((product) => <button type="button" key={product.id} onClick={() => onAdd(product)} className="flex min-h-36 min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition active:scale-[.98] hover:border-emerald-300 hover:shadow-md"><div className="flex w-full items-start justify-between gap-2"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><Boxes size={17} /></span><span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-600">Tồn {product.stock}</span></div><p className="mt-3 line-clamp-2 min-h-10 break-words text-[13px] font-extrabold leading-5">{product.name}</p><p className="mt-1 truncate text-[11px] text-slate-400">{product.sku}</p><div className="mt-auto pt-2 text-right"><span className="text-[10px] text-slate-400">Giá nhập</span><strong className="block truncate text-sm text-slate-800">{money(product.purchasePrice)}</strong></div></button>)}</div>{visibleCount < products.length && <button type="button" onClick={() => setVisibleCount((count) => count + 40)} className="mx-auto mt-4 block rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-sm font-extrabold text-emerald-700">Xem thêm {Math.min(40, products.length - visibleCount)} sản phẩm</button>}</>;
});

export default function BulkStockReceiptModal({ products, onClose, onSave }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [lines, setLines] = useState([]);
  const [mobileView, setMobileView] = useState("products");
  const [showNew, setShowNew] = useState(false);
  const [draft, setDraft] = useState(blankProduct);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const requestKey = useRef(createRequestKey());
  const suggestions = useMemo(() => buildInventorySuggestions(products), [products]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  const filtered = useMemo(() => products.filter((product) => `${product.sku} ${product.name} ${product.category}`.toLocaleLowerCase("vi").includes(deferredQuery.toLocaleLowerCase("vi"))), [products, deferredQuery]);

  const addExisting = useCallback((product) => setLines((current) => {
    const found = current.find((line) => line.productId === product.id);
    return found ? current.map((line) => line.rowId === found.rowId ? { ...line, quantity: Number(line.quantity) + 1 } : line) : [...current, lineFromProduct(product)];
  }), []);

  const addNew = () => {
    if (draft.sku.trim().length < 2 || draft.name.trim().length < 2 || draft.category.trim().length < 2) {
      setError("Hàng mới cần có SKU, tên và nhóm hàng.");
      return;
    }
    if (products.some((product) => product.sku.toUpperCase() === draft.sku.trim().toUpperCase()) || lines.some((line) => line.sku.toUpperCase() === draft.sku.trim().toUpperCase())) {
      setError(`SKU ${draft.sku.trim().toUpperCase()} đã có; hãy chọn sản phẩm đó ở danh sách bên trái.`);
      return;
    }
    setLines((current) => [...current, lineFromProduct({ ...draft, sku: draft.sku.trim().toUpperCase(), name: draft.name.trim(), category: draft.category.trim(), supplierName: draft.supplierName.trim() })]);
    setDraft(blankProduct);
    setShowNew(false);
    setMobileView("receipt");
    setError("");
  };

  const updateLine = (rowId, field, value) => setLines((current) => current.map((line) => {
    if (line.rowId !== rowId) return line;
    if (field === "supplierName") {
      const matched = findSupplier(suggestions.suppliers, value);
      return { ...line, supplierName: value, supplierPhone: matched?.phone || line.supplierPhone };
    }
    return { ...line, [field]: value };
  }));
  const updateDraftSupplier = (value) => {
    const matched = findSupplier(suggestions.suppliers, value);
    setDraft((current) => ({ ...current, supplierName: value, supplierPhone: matched?.phone || current.supplierPhone }));
  };

  const submit = async () => {
    if (!lines.length) return setError("Hãy chọn ít nhất một loại hàng để nhập kho.");
    setSaving(true);
    setError("");
    try {
      await onSave({
        requestKey: requestKey.current,
        note: note.trim(),
        items: lines.map(({ rowId: _rowId, ...line }) => {
          const calculated = calculateProductPricing(line);
          return {
            ...line,
            productId: line.productId || null,
            sku: line.sku.trim().toUpperCase(),
            name: line.name.trim(),
            category: line.category.trim(),
            unit: line.unit.trim(),
            supplierName: line.supplierName.trim(),
            supplierPhone: line.supplierPhone.trim(),
            listPrice: Number(line.listPrice) > 0 ? Number(line.listPrice) : null,
            purchaseDiscountPercent: Number(line.listPrice) > 0 ? Number(line.purchaseDiscountPercent) : 0,
            purchasePrice: calculated.purchasePrice,
            saleDiscountPercent: Number(line.listPrice) > 0 ? Number(line.saleDiscountPercent) : 0,
            price: calculated.price,
            minStock: Number(line.minStock),
            quantity: Number(line.quantity),
          };
        }),
      });
      onClose();
    } catch (requestError) {
      setError(detailMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  return <div className="fixed inset-0 z-50 bg-slate-950/55 p-0 sm:p-3" role="dialog" aria-modal="true" aria-label="Nhập kho nhiều sản phẩm">
    <div className="mx-auto flex h-[100dvh] max-w-7xl flex-col overflow-hidden bg-slate-50 shadow-2xl sm:h-full sm:rounded-2xl">
      <header className="flex shrink-0 items-start gap-3 border-b border-slate-200 bg-white p-3 sm:p-5"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 sm:size-11"><PackagePlus size={21} /></span><div className="min-w-0"><h3 className="text-lg font-extrabold sm:text-xl">Nhập kho</h3><p className="mt-0.5 line-clamp-1 text-xs text-slate-500 sm:mt-1 sm:text-sm">Chọn nhiều hàng hoặc tạo hàng mới trong một lần nhập.</p></div><button onClick={onClose} className="ml-auto shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={20} /></button></header>
      {error && <div role="alert" className="mx-4 mt-3 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}

      <div className="grid shrink-0 grid-cols-2 gap-1 border-b border-slate-200 bg-white p-2 lg:hidden">
        <button type="button" onClick={() => setMobileView("products")} className={`rounded-xl px-3 py-2.5 text-sm font-extrabold ${mobileView === "products" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"}`}>Chọn hàng</button>
        <button type="button" onClick={() => setMobileView("receipt")} className={`relative rounded-xl px-3 py-2.5 text-sm font-extrabold ${mobileView === "receipt" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"}`}>Phiếu nhập ({lines.length}){lines.length > 0 && mobileView !== "receipt" && <span className="absolute right-2 top-2 size-2 rounded-full bg-amber-400" />}</button>
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[1fr_470px]">
        <section className={`${mobileView === "products" ? "block" : "hidden"} min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 lg:block`}>
          <div className="flex flex-col gap-2 sm:flex-row"><label className="relative flex-1"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm" placeholder="Tìm SKU, tên hoặc nhóm hàng..." /></label><button onClick={() => setShowNew((current) => !current)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white"><Plus size={17} /> Hàng mới</button></div>

          {showNew && <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50 p-4"><div className="flex items-center justify-between"><strong className="text-sm text-blue-900">Tạo hàng mới</strong><button onClick={() => setShowNew(false)} className="text-blue-500"><X size={17} /></button></div><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"><input value={draft.sku} onChange={(event) => setDraft((current) => ({ ...current, sku: event.target.value }))} className="h-10 rounded-xl border border-blue-200 px-3 text-sm uppercase" placeholder="SKU*" /><input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} className="h-10 rounded-xl border border-blue-200 px-3 text-sm" placeholder="Tên sản phẩm*" /><input list="receipt-category-suggestions" value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))} className="h-10 rounded-xl border border-blue-200 px-3 text-sm" placeholder="Chọn hoặc nhập nhóm hàng*" /><input list="receipt-unit-suggestions" value={draft.unit} onChange={(event) => setDraft((current) => ({ ...current, unit: event.target.value }))} className="h-10 rounded-xl border border-blue-200 px-3 text-sm" placeholder="Chọn hoặc nhập đơn vị" /><input list="receipt-supplier-suggestions" value={draft.supplierName} onChange={(event) => updateDraftSupplier(event.target.value)} className="h-10 rounded-xl border border-blue-200 px-3 text-sm" placeholder="Nhà phân phối (không bắt buộc)" /><input value={draft.supplierPhone} onChange={(event) => setDraft((current) => ({ ...current, supplierPhone: event.target.value }))} className="h-10 rounded-xl border border-blue-200 px-3 text-sm" placeholder="Điện thoại NPP tự điền" /></div><button onClick={addNew} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white"><Plus size={16} /> Thêm vào danh sách nhập</button></div>}

          <datalist id="receipt-category-suggestions">{suggestions.categories.map((value) => <option key={value} value={value} />)}</datalist>
          <datalist id="receipt-unit-suggestions">{suggestions.units.map((value) => <option key={value} value={value} />)}</datalist>
          <datalist id="receipt-supplier-suggestions">{suggestions.suppliers.map((supplier) => <option key={supplier.name} value={supplier.name}>{supplier.phone}</option>)}</datalist>

          <StockProductGrid products={filtered} onAdd={addExisting} />
        </section>

        <aside className={`${mobileView === "receipt" ? "flex" : "hidden"} min-h-0 flex-col bg-white lg:flex lg:border-l lg:border-slate-200`}><div className="hidden border-b border-slate-100 p-4 lg:block"><h4 className="font-extrabold">Danh sách nhập hàng</h4><p className="text-xs text-slate-500">{lines.length} loại hàng</p></div><div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3">{lines.map((line) => { const usesList = Number(line.listPrice) > 0; const calculated = calculateProductPricing(line); return <article key={line.rowId} className="rounded-2xl border border-slate-200 bg-slate-50 p-3"><div className="flex items-start gap-2"><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold">{line.name}</p><p className="text-xs text-slate-400">{line.sku} · {line.productId ? "Có sẵn" : "Hàng mới"}</p></div><button onClick={() => setLines((current) => current.filter((item) => item.rowId !== line.rowId))} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 size={16} /></button></div><div className="mt-3 flex items-center justify-between"><span className="text-xs font-bold text-slate-500">Số lượng</span><div className="flex items-center rounded-lg border border-slate-200 bg-white"><button onClick={() => updateLine(line.rowId, "quantity", Math.max(1, Number(line.quantity) - 1))} className="p-2"><Minus size={14} /></button><input type="number" min="1" max="1000000" value={line.quantity} onChange={(event) => updateLine(line.rowId, "quantity", event.target.value)} className="w-16 border-x border-slate-200 py-2 text-center text-sm font-bold" /><button onClick={() => updateLine(line.rowId, "quantity", Number(line.quantity) + 1)} className="p-2"><Plus size={14} /></button></div></div><div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2"><label className="text-[11px] font-bold text-slate-500">Nhà phân phối<input value={line.supplierName} onChange={(event) => updateLine(line.rowId, "supplierName", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm" /></label><label className="text-[11px] font-bold text-slate-500">Giá niêm yết<input type="number" min="0" value={line.listPrice} onChange={(event) => updateLine(line.rowId, "listPrice", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm" placeholder="Không bắt buộc" /></label><label className="text-[11px] font-bold text-slate-500">CK nhập %{usesList && <span className="ml-1 text-emerald-600">→ {money(calculated.purchasePrice)}</span>}<input disabled={!usesList} type="number" min="0" max="100" step="0.01" value={line.purchaseDiscountPercent} onChange={(event) => updateLine(line.rowId, "purchaseDiscountPercent", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100" /></label><label className="text-[11px] font-bold text-slate-500">Giá nhập<input readOnly={usesList} type="number" min="0" value={usesList ? calculated.purchasePrice : line.purchasePrice} onChange={(event) => updateLine(line.rowId, "purchasePrice", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm read-only:bg-emerald-50" /></label><label className="text-[11px] font-bold text-slate-500">CK bán %{usesList && <span className="ml-1 text-blue-600">→ {money(calculated.price)}</span>}<input disabled={!usesList} type="number" min="0" max="100" step="0.01" value={line.saleDiscountPercent} onChange={(event) => updateLine(line.rowId, "saleDiscountPercent", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm disabled:bg-slate-100" /></label><label className="text-[11px] font-bold text-slate-500">Giá bán<input readOnly={usesList} type="number" min="0" value={usesList ? calculated.price : line.price} onChange={(event) => updateLine(line.rowId, "price", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm read-only:bg-blue-50" /></label>{!line.productId && <><label className="text-[11px] font-bold text-slate-500">Tồn tối thiểu<input type="number" min="0" value={line.minStock} onChange={(event) => updateLine(line.rowId, "minStock", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm" /></label><label className="text-[11px] font-bold text-slate-500">Điện thoại NPP<input value={line.supplierPhone} onChange={(event) => updateLine(line.rowId, "supplierPhone", event.target.value)} className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm" /></label></>}</div></article>; })}{!lines.length && <div className="py-16 text-center text-sm text-slate-400"><PackagePlus className="mx-auto mb-3" /><p>Chọn sản phẩm ở tab “Chọn hàng” để bắt đầu.</p></div>}</div><div className="shrink-0 border-t border-slate-100 bg-white p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:p-4"><textarea rows="2" maxLength="500" value={note} onChange={(event) => setNote(event.target.value)} className="w-full rounded-xl border border-slate-200 p-3 text-sm" placeholder="Ghi chú lần nhập..." /><button disabled={saving || !lines.length} onClick={submit} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white disabled:opacity-50">{saving && <Loader2 size={17} className="animate-spin" />} Xác nhận nhập {lines.length} loại hàng</button></div></aside>
      </div>
    </div>
  </div>;
}
