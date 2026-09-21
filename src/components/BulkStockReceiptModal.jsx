import { Boxes, ChevronDown, ChevronUp, Loader2, Minus, PackagePlus, Plus, Trash2, X } from "lucide-react";
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { money } from "../utils/format";
import { calculateProductPricing } from "../utils/pricing";
import { buildInventorySuggestions } from "../utils/inventorySuggestions";
import { searchRelevance } from "../utils/search";
import SearchField from "./SearchField";
import { formatQuantity, roundQuantity } from "../utils/units";

let sequence = 0;
const blankProduct = { sku: "", name: "", category: "", unit: "Cái", secondaryUnit: "", conversionFactor: "", supplierName: "", supplierPhone: "", listPrice: "", purchaseDiscountPercent: "", purchasePrice: "", saleDiscountPercent: null, price: "", minStock: "" };

function createRequestKey() {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  return `stock-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function lineFromProduct(product) {
  sequence += 1;
  const storedSaleDiscount = product.saleDiscountPercent || 0;
  const calculatedStoredSalePrice = product.listPrice
    ? Math.round(product.listPrice * (1 - storedSaleDiscount / 100))
    : null;
  return {
    rowId: `receipt-${sequence}`,
    productId: product.id || "",
    sku: product.sku,
    name: product.name,
    category: product.category,
    unit: product.unit,
    secondaryUnit: product.secondaryUnit || "",
    conversionFactor: product.conversionFactor || "",
    supplierName: product.supplierName === "Chưa cập nhật" ? "" : product.supplierName || "",
    supplierPhone: product.supplierPhone || "",
    listPrice: product.listPrice || "",
    purchaseDiscountPercent: product.purchaseDiscountPercent || 0,
    purchasePrice: product.purchasePrice || 0,
    saleDiscountPercent: calculatedStoredSalePrice === product.price ? storedSaleDiscount : null,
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
  return <><div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">{visibleProducts.map((product) => <button type="button" key={product.id} onClick={() => onAdd(product)} className="flex min-h-40 min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition active:scale-[.98] hover:border-emerald-300 hover:shadow-md"><div className="flex w-full items-start justify-between gap-2"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><Boxes size={20} /></span><span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[13px] font-bold text-slate-600">Tồn {formatQuantity(product.stock)}</span></div><p className="mt-3 line-clamp-2 min-h-12 break-words text-base font-extrabold leading-6">{product.name}</p><p className="mt-1 truncate text-sm text-slate-500">{product.sku} · {product.unit}</p><div className="mt-auto pt-2 text-right"><span className="text-[13px] text-slate-500">Giá nhập</span><strong className="block truncate text-lg text-slate-900">{money(product.purchasePrice)}</strong></div></button>)}</div>{visibleCount < products.length && <button type="button" onClick={() => setVisibleCount((count) => count + 40)} className="mx-auto mt-4 block rounded-xl border border-emerald-200 bg-white px-5 py-3 text-lg font-extrabold text-emerald-700">Xem thêm {Math.min(40, products.length - visibleCount)} sản phẩm</button>}</>;
});

function ReceiptPanel({ mobileView, lines, expandedRows, note, saving, onNoteChange, onUpdate, onToggle, onRemove, onSubmit }) {
  return (
    <section className={`${mobileView === "receipt" ? "flex" : "hidden"} min-h-0 flex-col bg-white lg:flex lg:border-l lg:border-slate-200`}>
      <div className="hidden border-b border-slate-100 p-4 lg:block">
        <h4 className="text-xl font-extrabold">Phiếu nhập</h4>
        <p className="text-base text-slate-500">{lines.length} loại hàng</p>
      </div>
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain p-3">
        {lines.map((line) => {
          const usesList = Number(line.listPrice) > 0;
          const usesSaleDiscount = usesList && line.saleDiscountPercent !== null;
          const calculated = calculateProductPricing(line);
          const expanded = expandedRows.includes(line.rowId);
          return (
            <article key={line.rowId} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-lg font-extrabold leading-6">{line.name}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{line.productId ? "Hàng có sẵn" : "Hàng mới"}</p>
                </div>
                <button type="button" onClick={() => onRemove(line.rowId)} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50" aria-label={`Xóa ${line.name}`}><Trash2 size={16} /></button>
              </div>

              <div className="mt-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13px] font-bold uppercase tracking-wide text-slate-500">Nhập / Bán</p>
                  <p className="mt-0.5 text-base font-extrabold text-slate-800">{money(calculated.purchasePrice)} / <span className="text-blue-700">{money(calculated.price)}</span></p>
                </div>
                <div className="flex shrink-0 items-center rounded-xl border border-slate-200 bg-white">
                  <button type="button" onClick={() => onUpdate(line.rowId, "quantity", Math.max(0.001, roundQuantity(Number(line.quantity) - 1)))} className="p-2.5" aria-label="Giảm số lượng"><Minus size={14} /></button>
                  <input aria-label={`Số lượng ${line.name}`} title={`Nhập theo đơn vị chính: ${line.unit}`} type="number" inputMode="decimal" min="0.001" step="0.001" max="1000000" value={line.quantity} onChange={(event) => onUpdate(line.rowId, "quantity", event.target.value)} className="w-20 border-x border-slate-200 py-2.5 text-center text-lg font-extrabold" />
                  <button type="button" onClick={() => onUpdate(line.rowId, "quantity", roundQuantity(Number(line.quantity) + 1))} className="p-2.5" aria-label="Tăng số lượng"><Plus size={14} /></button>
                </div>
              </div>

              <button type="button" onClick={() => onToggle(line.rowId)} className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-white py-2.5 text-base font-extrabold text-slate-700 ring-1 ring-slate-200">
                {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}{expanded ? "Thu gọn" : "Chỉnh giá"}
              </button>

              {expanded && <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3">
                <label className="col-span-2 text-sm font-bold text-slate-600">Giá niêm yết <span className="font-normal text-slate-500">(không bắt buộc)</span><input type="number" min="0" value={line.listPrice} onChange={(event) => onUpdate(line.rowId, "listPrice", event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-lg" /></label>
                <label className="text-sm font-bold text-slate-600">CK nhập %<input disabled={!usesList} type="number" min="0" max="100" step="0.01" value={line.purchaseDiscountPercent} onChange={(event) => onUpdate(line.rowId, "purchaseDiscountPercent", event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-lg disabled:bg-slate-100" /></label>
                <label className="col-span-2 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm font-bold text-slate-700"><input type="checkbox" disabled={!usesList} checked={usesSaleDiscount} onChange={(event) => onUpdate(line.rowId, "saleDiscountPercent", event.target.checked ? "" : null)} className="size-5 disabled:opacity-40" /> Tính giá bán theo giá niêm yết</label>
                <label className="text-sm font-bold text-slate-600">CK bán %<input disabled={!usesSaleDiscount} type="number" min="0" max="100" step="0.01" value={line.saleDiscountPercent ?? ""} onChange={(event) => onUpdate(line.rowId, "saleDiscountPercent", event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-lg disabled:bg-slate-100" placeholder="0" /></label>
                <label className="text-sm font-bold text-slate-600">Giá nhập<input readOnly={usesList} type="number" min="0" value={usesList ? calculated.purchasePrice : line.purchasePrice} onChange={(event) => onUpdate(line.rowId, "purchasePrice", event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-lg read-only:bg-emerald-50" placeholder="0" /></label>
                <label className="text-sm font-bold text-slate-600">Giá bán<input readOnly={usesSaleDiscount} type="number" min="0" value={usesSaleDiscount ? calculated.price : line.price} onChange={(event) => onUpdate(line.rowId, "price", event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-lg read-only:bg-blue-50" placeholder="0" /></label>
                {!line.productId && <><label className="col-span-2 text-sm font-bold text-slate-600">Tồn tối thiểu ({line.unit})<input type="number" min="0" step="0.001" value={line.minStock} onChange={(event) => onUpdate(line.rowId, "minStock", event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-lg" /></label><label className="text-sm font-bold text-slate-600">Đơn vị bán quy đổi<input value={line.secondaryUnit} onChange={(event) => onUpdate(line.rowId, "secondaryUnit", event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-lg" placeholder="Ví dụ: Mét" /></label><label className="text-sm font-bold text-slate-600">Hệ số quy đổi<input disabled={!line.secondaryUnit} required={Boolean(line.secondaryUnit)} type="number" min="0.001" step="0.001" value={line.conversionFactor} onChange={(event) => onUpdate(line.rowId, "conversionFactor", event.target.value)} className="mt-1 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-lg disabled:bg-slate-100" placeholder={`1 ${line.unit} = ?`} /></label></>}
              </div>}
            </article>
          );
        })}
        {!lines.length && <div className="py-16 text-center text-lg text-slate-500"><PackagePlus className="mx-auto mb-3" /><p>Chọn sản phẩm ở tab “Chọn hàng” để bắt đầu.</p></div>}
      </div>
      <div className="shrink-0 border-t border-slate-100 bg-white p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:p-4">
        <textarea rows="1" maxLength="500" value={note} onChange={(event) => onNoteChange(event.target.value)} className="w-full resize-none rounded-xl border border-slate-200 p-3 text-lg" placeholder="Ghi chú lần nhập (không bắt buộc)" />
        <button type="button" disabled={saving || !lines.length} onClick={onSubmit} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-4 text-lg font-extrabold text-white disabled:opacity-50">{saving && <Loader2 size={21} className="animate-spin" />} Xác nhận nhập {lines.length} loại hàng</button>
      </div>
    </section>
  );
}

export default function BulkStockReceiptModal({ products, onClose, onSave }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [lines, setLines] = useState([]);
  const [expandedRows, setExpandedRows] = useState([]);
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

  const filtered = useMemo(() => {
    if (!deferredQuery.trim()) return products;
    return products
      .map((product) => ({ product, score: searchRelevance({ primary: product.name, code: product.sku, fields: [product.category, product.unit, product.secondaryUnit] }, deferredQuery) }))
      .filter(({ score }) => score >= 0)
      .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name, "vi", { numeric: true, sensitivity: "base" }))
      .map(({ product }) => product);
  }, [products, deferredQuery]);

  const addExisting = useCallback((product) => setLines((current) => {
    const found = current.find((line) => line.productId === product.id);
    return found ? current.map((line) => line.rowId === found.rowId ? { ...line, quantity: roundQuantity(Number(line.quantity) + 1) } : line) : [...current, lineFromProduct(product)];
  }), []);

  const addNew = () => {
    if ((draft.sku.trim() && draft.sku.trim().length < 2) || draft.name.trim().length < 2 || draft.category.trim().length < 2) {
      setError("Hàng mới cần có tên, nhóm hàng và mã tối thiểu 2 ký tự nếu nhập mã.");
      return;
    }
    if (draft.sku.trim() && (products.some((product) => product.sku.toUpperCase() === draft.sku.trim().toUpperCase()) || lines.some((line) => line.sku.toUpperCase() === draft.sku.trim().toUpperCase()))) {
      setError(`SKU ${draft.sku.trim().toUpperCase()} đã có; hãy chọn sản phẩm đó ở danh sách bên trái.`);
      return;
    }
    const newLine = lineFromProduct({ ...draft, sku: draft.sku.trim().toUpperCase(), name: draft.name.trim(), category: draft.category.trim() });
    setLines((current) => [...current, newLine]);
    setExpandedRows((current) => [...current, newLine.rowId]);
    setDraft(blankProduct);
    setShowNew(false);
    setMobileView("receipt");
    setError("");
  };

  const updateLine = (rowId, field, value) => setLines((current) => current.map((line) => line.rowId === rowId ? { ...line, [field]: value } : line));
  const toggleRow = (rowId) => setExpandedRows((current) => current.includes(rowId) ? current.filter((id) => id !== rowId) : [...current, rowId]);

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
            secondaryUnit: line.secondaryUnit.trim() || null,
            conversionFactor: line.secondaryUnit.trim() ? Number(line.conversionFactor) : null,
            supplierName: line.supplierName.trim(),
            supplierPhone: line.supplierPhone.trim(),
            listPrice: Number(line.listPrice) > 0 ? Number(line.listPrice) : null,
            purchaseDiscountPercent: Number(line.listPrice) > 0 ? Number(line.purchaseDiscountPercent) : 0,
            purchasePrice: calculated.purchasePrice,
            saleDiscountPercent: Number(line.listPrice) > 0 && line.saleDiscountPercent !== null ? Number(line.saleDiscountPercent) : null,
            price: calculated.price,
            minStock: roundQuantity(line.minStock || 0, 6),
            quantity: roundQuantity(line.quantity, 6),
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
      <header className="flex shrink-0 items-start gap-3 border-b border-slate-200 bg-white p-3 sm:p-5"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 sm:size-14"><PackagePlus size={26} /></span><div className="min-w-0"><h3 className="text-2xl font-extrabold sm:text-3xl">Nhập kho</h3><p className="mt-0.5 line-clamp-1 text-base text-slate-600 sm:mt-1 sm:text-lg">Chọn nhiều hàng hoặc tạo hàng mới trong một lần nhập.</p></div><button onClick={onClose} className="ml-auto shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={25} /></button></header>
      {error && <div role="alert" className="mx-4 mt-3 rounded-xl bg-rose-50 px-4 py-3 text-lg font-semibold text-rose-700">{error}</div>}

      <div className="grid shrink-0 grid-cols-2 gap-1 border-b border-slate-200 bg-white p-2 lg:hidden">
        <button type="button" onClick={() => setMobileView("products")} className={`rounded-xl px-3 py-3 text-lg font-extrabold ${mobileView === "products" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"}`}>Chọn hàng</button>
        <button type="button" onClick={() => setMobileView("receipt")} className={`relative rounded-xl px-3 py-3 text-lg font-extrabold ${mobileView === "receipt" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"}`}>Phiếu nhập ({lines.length}){lines.length > 0 && mobileView !== "receipt" && <span className="absolute right-2 top-2 size-2 rounded-full bg-amber-400" />}</button>
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[1fr_470px] [&>aside]:hidden">
        <section className={`${mobileView === "products" ? "block" : "hidden"} min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 lg:block`}>
          <div className="flex flex-col gap-2 sm:flex-row"><SearchField value={query} onChange={setQuery} ariaLabel="Tìm hàng nhập kho" placeholder="Tìm SKU, tên hoặc nhóm hàng..." className="flex-1" inputClassName="h-14 text-lg" /><button onClick={() => setShowNew((current) => !current)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-lg font-bold text-white"><Plus size={21} /> Hàng mới</button></div>

          {showNew && <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50 p-4"><div className="flex items-center justify-between"><strong className="text-lg text-blue-900">Tạo hàng mới</strong><button onClick={() => setShowNew(false)} className="text-blue-500"><X size={21} /></button></div><div className="mt-3 grid gap-3 sm:grid-cols-2"><input value={draft.sku} onChange={(event) => setDraft((current) => ({ ...current, sku: event.target.value }))} className="h-14 rounded-xl border border-blue-200 px-3 text-lg uppercase" placeholder="Mã tự động: SP000001" /><input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} className="h-14 rounded-xl border border-blue-200 px-3 text-lg" placeholder="Tên sản phẩm*" /><input list="receipt-category-suggestions" value={draft.category} onChange={(event) => setDraft((current) => ({ ...current, category: event.target.value }))} className="h-14 rounded-xl border border-blue-200 px-3 text-lg" placeholder="Chọn hoặc nhập nhóm hàng*" /><input list="receipt-unit-suggestions" value={draft.unit} onChange={(event) => setDraft((current) => ({ ...current, unit: event.target.value }))} className="h-14 rounded-xl border border-blue-200 px-3 text-lg" placeholder="Chọn hoặc nhập đơn vị" /></div><button onClick={addNew} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3.5 text-lg font-bold text-white sm:w-auto"><Plus size={20} /> Thêm vào phiếu nhập</button></div>}

          <datalist id="receipt-category-suggestions">{suggestions.categories.map((value) => <option key={value} value={value} />)}</datalist>
          <datalist id="receipt-unit-suggestions">{suggestions.units.map((value) => <option key={value} value={value} />)}</datalist>

          <StockProductGrid products={filtered} onAdd={addExisting} />
        </section>

        <ReceiptPanel
          mobileView={mobileView}
          lines={lines}
          expandedRows={expandedRows}
          note={note}
          saving={saving}
          onNoteChange={setNote}
          onUpdate={updateLine}
          onToggle={toggleRow}
          onRemove={(rowId) => setLines((current) => current.filter((item) => item.rowId !== rowId))}
          onSubmit={submit}
        />

      </div>
    </div>
  </div>;
}
