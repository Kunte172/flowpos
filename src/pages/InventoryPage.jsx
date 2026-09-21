import { AlertTriangle, Boxes, Eye, PackagePlus, Pencil, Trash2 } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import ProductExcelTools from "../components/ProductExcelTools";
import ProductFormModal from "../components/ProductFormModal";
import BulkStockReceiptModal from "../components/BulkStockReceiptModal";
import ProductDetailsModal from "../components/ProductDetailsModal";
import SearchField from "../components/SearchField";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import { useApp } from "../store/AppContext";
import { money } from "../utils/format";
import { buildInventorySuggestions } from "../utils/inventorySuggestions";
import { searchRelevance } from "../utils/search";
import { formatQuantity } from "../utils/units";

export default function InventoryPage() {
  const {
    products, receiveStock, createProduct, updateProduct, deleteProduct, importProducts,
  } = useApp();
  const { can, user } = useAuth();
  const canUpdateStock = can(PERMISSIONS.INVENTORY_UPDATE);
  const canManageProducts = can(PERMISSIONS.PRODUCTS_MANAGE);
  const canUseExcel = ["OWNER", "ADMIN"].includes(user?.role);
  const [query, setQuery] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState("SKU_ASC");
  const [editingProduct, setEditingProduct] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [detailProduct, setDetailProduct] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const deferredQuery = useDeferredValue(query);
  const suggestions = useMemo(() => buildInventorySuggestions(products), [products]);

  const filtered = useMemo(() => products
    .filter((product) => (!onlyLow || product.stock <= product.minStock)
      && (categoryFilter === "ALL" || product.category === categoryFilter))
    .map((product) => ({ product, score: searchRelevance({ primary: product.name, code: product.sku, fields: [product.category, product.unit, product.secondaryUnit] }, deferredQuery) }))
    .filter(({ score }) => score >= 0)
    .sort((a, b) => {
      if (deferredQuery.trim() && b.score !== a.score) return b.score - a.score;
      if (sortOrder === "SKU_DESC") return b.product.sku.localeCompare(a.product.sku, "vi", { numeric: true, sensitivity: "base" });
      if (sortOrder === "NAME_ASC") return a.product.name.localeCompare(b.product.name, "vi", { numeric: true, sensitivity: "base" });
      return a.product.sku.localeCompare(b.product.sku, "vi", { numeric: true, sensitivity: "base" });
    })
    .map(({ product }) => product), [categoryFilter, onlyLow, products, deferredQuery, sortOrder]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedProducts = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => { setPage(1); }, [query, onlyLow, categoryFilter, sortOrder, pageSize]);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  const saveProduct = async (input) => {
    setError("");
    setMessage("");
    if (editingProduct) {
      const product = await updateProduct(editingProduct.id, input);
      setMessage(`Đã cập nhật ${product.name}.`);
    } else {
      const product = await createProduct(input);
      setMessage(`Đã thêm ${product.name} vào kho.`);
    }
    setEditingProduct(null);
  };

  const removeProduct = async (product) => {
    if (!window.confirm(`Xóa ${product.name} (${product.sku}) khỏi danh sách bán và kho?\n\nĐơn hàng cũ vẫn được giữ nguyên.`)) return;
    setError("");
    setMessage("");
    try {
      await deleteProduct(product.id);
      setMessage(`Đã xóa ${product.name}. Owner, Admin hoặc Quản lý có thể hoàn tác trong Nhật ký hoạt động.`);
    } catch (requestError) {
      setError(requestError.message || "Không xóa được sản phẩm.");
    }
  };

  const saveReceipt = async (input) => {
    setError("");
    setMessage("");
    try {
      const summary = await receiveStock(input);
      setMessage(`Đã nhập ${summary.total} loại hàng: tạo mới ${summary.created}, cập nhật ${summary.updated}.`);
    } catch (requestError) {
      setError(requestError.message || "Không nhập được hàng vào kho.");
      throw requestError;
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:flex">
        <button onClick={() => setOnlyLow(!onlyLow)} title="Chỉ xem sắp hết" className={`inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2.5 text-xs font-bold sm:px-3 ${onlyLow ? "bg-rose-600 text-white" : "border border-slate-200 bg-white text-slate-600"}`}><AlertTriangle size={16} /> Sắp hết</button>
        {canUpdateStock && <button onClick={() => setShowReceipt(true)} className="inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-2 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 sm:px-3"><PackagePlus size={16} /> Nhập kho</button>}
        {canManageProducts && <button onClick={() => { setEditingProduct(null); setShowForm(true); }} className="inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-2 py-2.5 text-xs font-bold text-white hover:bg-blue-700 sm:px-3"><PackagePlus size={16} /> Thêm hàng</button>}
      </div>

      {(message || error) && <div role="status" className={`rounded-xl px-4 py-3 text-sm font-semibold ${error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{error || message}</div>}

      {canUseExcel && <ProductExcelTools products={products} canManage onImport={importProducts} />}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-2 border-b border-slate-100 p-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
          <SearchField value={query} onChange={setQuery} ariaLabel="Tìm vật tư" />
          <select aria-label="Lọc theo nhóm hàng" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="h-10 min-w-0 rounded-xl border border-slate-200 bg-white px-2 text-xs font-bold text-slate-600"><option value="ALL">Tất cả nhóm</option>{suggestions.categories.map((category) => <option key={category} value={category}>{category}</option>)}</select>
          <select aria-label="Sắp xếp sản phẩm" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} className="h-10 min-w-0 rounded-xl border border-slate-200 bg-white px-2 text-xs font-bold text-slate-600"><option value="SKU_ASC">Mã A–Z</option><option value="SKU_DESC">Mã Z–A</option><option value="NAME_ASC">Tên A–Z</option></select>
          <select aria-label="Số sản phẩm mỗi trang" value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))} className="h-10 min-w-0 rounded-xl border border-slate-200 bg-white px-2 text-xs font-bold text-slate-600"><option value="20">20/trang</option><option value="50">50/trang</option><option value="100">100/trang</option></select>
        </div>
        <div className="space-y-3 p-3 md:hidden">
          {pagedProducts.map((product) => {
            const low = product.stock <= product.minStock;
            return <article key={product.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><Boxes size={18} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="line-clamp-2 text-sm font-extrabold leading-5">{product.name}</p>{product.isForSale === false && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-extrabold text-slate-600">Ngừng bán</span>}</div><p className="mt-0.5 text-xs text-slate-400">{product.sku} · {product.category}</p>{product.secondaryUnit && <p className="mt-0.5 text-[10px] font-bold text-blue-600">1 {product.unit} = {formatQuantity(product.conversionFactor, 6)} {product.secondaryUnit}</p>}</div><span className={`shrink-0 rounded-full px-2 py-1 text-xs font-extrabold ${low ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{formatQuantity(product.stock)} {product.unit}</span></div>
              <div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-xl bg-white p-2.5"><p className="text-[10px] uppercase text-slate-400">Giá nhập</p><p className="mt-0.5 text-sm font-extrabold text-emerald-700">{money(product.purchasePrice || 0)}</p></div><div className="rounded-xl bg-white p-2.5"><p className="text-[10px] uppercase text-slate-400">Giá bán</p><p className="mt-0.5 text-sm font-extrabold text-blue-700">{money(product.price)}</p></div></div>
              <div className="mt-3 flex justify-end gap-2"><button onClick={() => setDetailProduct(product)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-600"><Eye size={15} /> Chi tiết</button>{canManageProducts && <><button onClick={() => { setEditingProduct(product); setShowForm(true); }} className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-extrabold text-blue-700"><Pencil size={15} /> Sửa</button><button onClick={() => removeProduct(product)} className="rounded-xl border border-rose-200 bg-white p-2 text-rose-600" aria-label={`Xóa ${product.name}`}><Trash2 size={16} /></button></>}</div>
            </article>;
          })}
          {!filtered.length && <div className="py-12 text-center"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Boxes /></span><p className="mt-3 font-bold text-slate-700">{products.length ? "Không tìm thấy sản phẩm phù hợp" : "Kho chưa có sản phẩm"}</p></div>}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-240 text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Vật tư</th><th className="px-5 py-3">Nhóm</th><th className="px-5 py-3">Ba mức giá</th><th className="px-5 py-3">Tồn kho</th><th className="px-5 py-3 text-right">Thao tác</th></tr></thead>
            <tbody>
              {pagedProducts.map((product) => {
                const low = product.stock <= product.minStock;
                return <tr key={product.id} className="border-t border-slate-100">
                  <td className="px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600"><Boxes size={18} /></span><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="font-bold">{product.name}</p>{product.isForSale === false && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-extrabold text-slate-600">Ngừng kinh doanh</span>}</div><p className="text-xs text-slate-400">{product.sku}</p></div></div></td>
                  <td className="px-5 py-4 text-slate-500">{product.category}</td>
                  <td className="px-5 py-4"><p className="text-xs text-slate-400">Niêm yết <strong className="text-slate-600">{product.listPrice ? money(product.listPrice) : "—"}</strong></p><p className="mt-1 text-xs text-slate-400">Nhập <strong className="text-emerald-700">{money(product.purchasePrice || 0)}</strong>{product.listPrice ? ` (-${product.purchaseDiscountPercent || 0}%)` : ""}</p><p className="mt-1 text-xs text-slate-400">Bán <strong className="text-blue-700">{money(product.price)}</strong>{product.listPrice ? ` (-${product.saleDiscountPercent || 0}%)` : ""}</p></td>
                  <td className="px-5 py-4"><span className={`rounded-full px-2 py-1 text-xs font-extrabold ${low ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{formatQuantity(product.stock)} {product.unit}</span><p className="mt-1 text-[10px] text-slate-400">Ngưỡng: {formatQuantity(product.minStock)}</p>{product.secondaryUnit && <p className="mt-1 text-[10px] font-bold text-blue-600">1 {product.unit} = {formatQuantity(product.conversionFactor, 6)} {product.secondaryUnit}</p>}</td>
                  <td className="px-5 py-4"><div className="flex justify-end gap-2"><button onClick={() => setDetailProduct(product)} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-blue-200 hover:text-blue-700" title="Xem chi tiết"><Eye size={17} /></button>{canManageProducts && <><button onClick={() => { setEditingProduct(product); setShowForm(true); }} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-blue-200 hover:text-blue-700" title="Sửa sản phẩm"><Pencil size={17} /></button><button onClick={() => removeProduct(product)} className="rounded-lg border border-rose-100 p-2 text-rose-600 hover:bg-rose-50" title="Xóa sản phẩm"><Trash2 size={17} /></button></>}</div></td>
                </tr>;
              })}
              {!filtered.length && <tr><td colSpan={5} className="px-5 py-14 text-center"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-400"><Boxes /></span><p className="mt-3 font-bold text-slate-700">{products.length ? "Không tìm thấy sản phẩm phù hợp" : "Kho chưa có sản phẩm"}</p><p className="mt-1 text-sm text-slate-500">{canUpdateStock ? "Nhấn Nhập kho để nhập hàng có sẵn hoặc tạo nhiều sản phẩm mới cùng lúc." : "Vui lòng liên hệ Quản trị viên hoặc Quản lý để tạo danh mục."}</p></td></tr>}
            </tbody>
          </table>
        </div>
        {filtered.length > pageSize && <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"><p className="text-slate-500">Hiển thị {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} trên {filtered.length} sản phẩm</p><div className="flex gap-2"><button disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 px-3 py-2 font-bold disabled:opacity-40">Trang trước</button><span className="grid min-w-20 place-items-center rounded-lg bg-slate-100 px-3 py-2 font-bold">{page}/{totalPages}</span><button disabled={page === totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 px-3 py-2 font-bold disabled:opacity-40">Trang sau</button></div></div>}
      </section>

      {showForm && <ProductFormModal product={editingProduct} suggestions={suggestions} onClose={() => { setShowForm(false); setEditingProduct(null); }} onSave={saveProduct} />}
      {detailProduct && <ProductDetailsModal product={detailProduct} onClose={() => setDetailProduct(null)} />}
      {showReceipt && <BulkStockReceiptModal products={products} onClose={() => setShowReceipt(false)} onSave={saveReceipt} />}
    </div>
  );
}
