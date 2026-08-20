import { AnimatePresence, motion } from "framer-motion";
import { Minus, Percent, Plus, RefreshCw, Search, ShoppingCart, Trash2, X } from "lucide-react";
import { memo, useDeferredValue, useMemo, useRef, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import SaleSuccessModal from "../components/SaleSuccessModal";
import { useApp } from "../store/AppContext";
import { money } from "../utils/format";
import { announceSaleCompleted } from "../utils/deviceNotifications";
import { buildVietQrUrl } from "../utils/vietqr";

function normalized(value) {
  return String(value || "").trim().toLocaleLowerCase("vi");
}

const ProductGrid = memo(function ProductGrid({ products, query, category, addToCart }) {
  const deferredQuery = useDeferredValue(query);
  const filtered = useMemo(() => products.filter((product) =>
    product.isForSale !== false
    && (category === "Tất cả" || product.category === category)
    && `${product.name} ${product.sku}`.toLocaleLowerCase("vi").includes(deferredQuery.toLocaleLowerCase("vi"))), [category, deferredQuery, products]);

  return <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
    {filtered.map((product) => <button key={product.id} disabled={!product.stock} onClick={() => addToCart(product)} className="min-w-0 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50">
      <div className="flex items-start justify-between"><span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-600"><ShoppingCart size={20} /></span><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${product.stock <= product.minStock ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>Còn {product.stock}</span></div>
      <p className="mt-4 line-clamp-2 min-h-10 break-words text-sm font-extrabold text-slate-900">{product.name}</p>
      <p className="mt-1 truncate text-xs text-slate-400">{product.sku} · {product.unit}</p>
      <div className="mt-3 text-right"><p className="text-[10px] uppercase text-slate-400">Giá bán</p><p className="truncate text-lg font-extrabold text-blue-700">{money(product.price)}</p></div>
    </button>)}
    {!filtered.length && <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center text-sm font-semibold text-slate-500">Không có sản phẩm đang kinh doanh phù hợp.</div>}
  </div>;
});

export default function PosPage() {
  const { user } = useAuth();
  const { products, customers, paymentSettings, cart, addToCart, changeQuantity, checkout } = useApp();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerId, setCustomerId] = useState(null);
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerSuggestionsOpen, setCustomerSuggestionsOpen] = useState(false);
  const [success, setSuccess] = useState(null);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [discountType, setDiscountType] = useState("PERCENT");
  const [discountValue, setDiscountValue] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("QR ngân hàng");
  const [qrRevision, setQrRevision] = useState(0);
  const checkoutRequestKey = useRef(crypto.randomUUID());
  const categories = useMemo(() => ["Tất cả", ...new Set(products.filter((product) => product.isForSale !== false).map((product) => product.category))], [products]);
  const deferredCustomerQuery = useDeferredValue(customerQuery);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const numericDiscount = Math.max(0, Number(discountValue) || 0);
  const discountAmount = discountType === "PERCENT"
    ? Math.floor((subtotal * Math.min(numericDiscount, 100)) / 100)
    : Math.min(numericDiscount, subtotal);
  const grandTotal = subtotal - discountAmount;
  const checkoutQrUrl = buildVietQrUrl(paymentSettings, grandTotal, "THANH TOAN FLOWPOS");
  const refreshedQrUrl = checkoutQrUrl ? `${checkoutQrUrl}&refresh=${qrRevision}` : "";

  const customerSuggestions = useMemo(() => {
    const keyword = normalized(deferredCustomerQuery);
    if (!keyword) return [];
    return customers
      .filter((customer) => `${customer.name} ${customer.phone || ""}`.toLocaleLowerCase("vi").includes(keyword))
      .sort((a, b) => {
        const aStarts = normalized(a.name).startsWith(keyword) ? 1 : 0;
        const bStarts = normalized(b.name).startsWith(keyword) ? 1 : 0;
        return bStarts - aStarts || (b.totalSpent || 0) - (a.totalSpent || 0) || a.name.localeCompare(b.name, "vi");
      })
      .slice(0, 3);
  }, [deferredCustomerQuery, customers]);

  const pay = async (event) => {
    event.preventDefault();
    setPaying(true);
    setPaymentError("");
    const data = new FormData(event.currentTarget);
    try {
      const order = await checkout({
        requestKey: checkoutRequestKey.current,
        customer: data.get("customer"),
        customerId,
        customerPhone: data.get("customerPhone"),
        payment: data.get("payment"),
        discountType,
        discountValue: numericDiscount,
      });
      setShowCheckout(false);
      setCustomerQuery("");
      setCustomerId(null);
      setCustomerPhone("");
      setCustomerSuggestionsOpen(false);
      setDiscountValue(0);
      setPaymentMethod("QR ngân hàng");
      checkoutRequestKey.current = crypto.randomUUID();
      setSuccess(order);
      void announceSaleCompleted(order, user.storeName);
    } catch (error) {
      setPaymentError(error.message);
    } finally {
      setPaying(false);
    }
  };

  const selectCustomer = (customer) => {
    setCustomerQuery(customer.name);
    setCustomerId(customer.id);
    setCustomerPhone(customer.phone || "");
    setCustomerSuggestionsOpen(false);
  };

  return (
    <div className="grid min-w-0 min-h-[calc(100vh-8rem)] gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
      <section className="min-w-0">
        <div className="relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} /><input value={query} onChange={(e) => setQuery(e.target.value)} className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-4 text-sm shadow-sm focus:border-blue-400" placeholder="Tìm theo tên hoặc mã sản phẩm..." /></div>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">{categories.map((item) => <button onClick={() => setCategory(item)} key={item} className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${category === item ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-blue-300"}`}>{item}</button>)}</div>
        <ProductGrid products={products} query={query} category={category} addToCart={addToCart} />
      </section>

      <aside className="h-fit rounded-2xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-24">
        <div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h2 className="font-extrabold">Đơn hàng hiện tại</h2><p className="text-xs text-slate-500">{cart.length} loại vật tư</p></div><ShoppingCart className="text-blue-600" /></div>
        <div className="max-h-96 space-y-3 overflow-y-auto p-4">{cart.length === 0 ? <div className="py-14 text-center text-slate-400"><ShoppingCart className="mx-auto mb-3" /><p className="text-sm">Chọn vật tư để bắt đầu bán hàng</p></div> : cart.map((item) => <div key={item.id} className="rounded-xl bg-slate-50 p-3"><div className="flex justify-between gap-3"><div><p className="text-sm font-bold">{item.name}</p><p className="text-xs text-slate-500">{money(item.price)}</p></div><button aria-label={`Xóa ${item.name}`} onClick={() => changeQuantity(item.id, -item.quantity)} className="text-slate-400 hover:text-rose-600"><Trash2 size={16} /></button></div><div className="mt-3 flex items-center justify-between"><div className="flex items-center rounded-lg border border-slate-200 bg-white"><button aria-label="Giảm số lượng" className="p-1.5" onClick={() => changeQuantity(item.id, -1)}><Minus size={14} /></button><span className="w-8 text-center text-sm font-bold">{item.quantity}</span><button aria-label="Tăng số lượng" className="p-1.5" onClick={() => changeQuantity(item.id, 1)}><Plus size={14} /></button></div><strong className="text-sm">{money(item.price * item.quantity)}</strong></div></div>)}</div>
        <div className="border-t border-slate-100 p-5"><div className="flex justify-between text-sm text-slate-500"><span>Tạm tính</span><span>{money(subtotal)}</span></div>{discountAmount > 0 && <div className="mt-2 flex justify-between text-sm font-semibold text-emerald-700"><span>Chiết khấu</span><span>-{money(discountAmount)}</span></div>}<div className="mt-3 flex justify-between text-lg font-extrabold"><span>Khách cần trả</span><span className="text-blue-700">{money(grandTotal)}</span></div><button disabled={!cart.length} onClick={() => setShowCheckout(true)} className="mt-5 w-full rounded-xl bg-amber-500 py-3 text-sm font-extrabold text-white shadow-lg shadow-amber-500/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40">Thanh toán</button></div>
      </aside>

      <AnimatePresence>{showCheckout && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-60 grid place-items-center bg-slate-950/50 p-3 sm:p-4"><motion.form onSubmit={pay} initial={{ scale: .96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .96, opacity: 0 }} className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl sm:max-h-[calc(100dvh-2rem)]">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-6 py-5"><div><h2 className="text-xl font-extrabold">Xác nhận thanh toán</h2><p className="mt-1 text-sm text-slate-500">Khách cần trả {money(grandTotal)}</p></div><button type="button" className="rounded-lg p-2 hover:bg-slate-100" onClick={() => setShowCheckout(false)}><X /></button></div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
        <label className="relative mt-6 block text-sm font-bold">Tên khách hàng
          <input name="customer" autoComplete="off" value={customerQuery} onFocus={() => setCustomerSuggestionsOpen(true)} onChange={(e) => { setCustomerQuery(e.target.value); setCustomerId(null); setCustomerSuggestionsOpen(true); }} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" placeholder="Khách lẻ" />
          {customerSuggestionsOpen && customerSuggestions.length > 0 && <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">{customerSuggestions.map((customer) => <button key={customer.id} type="button" onMouseDown={(event) => { event.preventDefault(); selectCustomer(customer); }} className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-3 py-2.5 text-left last:border-0 hover:bg-blue-50"><span><span className="block text-sm font-bold text-slate-800">{customer.name}</span><span className="block text-xs font-normal text-slate-400">{customer.phone || "Chưa có số điện thoại"}</span></span><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">{customer.group}</span></button>)}</div>}
        </label>
        <label className="mt-4 block text-sm font-bold">Số điện thoại khách hàng<input name="customerPhone" value={customerPhone} onChange={(event) => { setCustomerPhone(event.target.value); setCustomerId(null); }} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" placeholder="Tự điền khi chọn khách đã có" /></label>
        <div className="mt-4 rounded-2xl border border-slate-200 p-4"><div className="flex items-center gap-2 text-sm font-bold text-slate-800"><Percent size={17} className="text-emerald-600" /> Chiết khấu</div><div className="mt-3 grid grid-cols-2 rounded-xl bg-slate-100 p-1"><button type="button" onClick={() => { setDiscountType("PERCENT"); setDiscountValue(0); }} className={`rounded-lg px-3 py-2 text-xs font-bold ${discountType === "PERCENT" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>Theo phần trăm (%)</button><button type="button" onClick={() => { setDiscountType("AMOUNT"); setDiscountValue(0); }} className={`rounded-lg px-3 py-2 text-xs font-bold ${discountType === "AMOUNT" ? "bg-white text-blue-700 shadow-sm" : "text-slate-500"}`}>Theo số tiền</button></div><label className="mt-3 block text-xs font-bold text-slate-600">{discountType === "PERCENT" ? "Phần trăm chiết khấu" : "Số tiền chiết khấu"}<div className="relative mt-1.5"><input required type="number" min="0" max={discountType === "PERCENT" ? 100 : subtotal} step="1" value={discountValue} onChange={(event) => setDiscountValue(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 px-3 pr-12 text-sm font-normal" /><span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">{discountType === "PERCENT" ? "%" : "đ"}</span></div></label><div className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-sm"><span className="text-slate-500">Được giảm</span><strong className="text-emerald-700">-{money(discountAmount)}</strong></div></div>
        <label className="mt-4 block text-sm font-bold">Phương thức<select name="payment" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal"><option>QR ngân hàng</option><option>Tiền mặt</option></select></label>
        {paymentError && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{paymentError}</p>}
        {paymentMethod === "QR ngân hàng" && (refreshedQrUrl ? <div className="mt-5 rounded-2xl bg-blue-50 p-4 text-center text-blue-700"><img key={qrRevision} src={refreshedQrUrl} alt="Mã VietQR thanh toán" className="mx-auto max-h-80 w-full rounded-xl object-contain" /><p className="mt-2 text-xs font-bold">VietQR đã điền sẵn {money(grandTotal)}</p><button type="button" onClick={() => setQrRevision((value) => value + 1)} className="mx-auto mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-extrabold text-blue-700 shadow-sm"><RefreshCw size={15} /> Làm mới QR</button></div> : <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-center text-sm font-semibold text-amber-800">Chưa cấu hình VietQR. OWNER/ADMIN cấu hình tại “Đơn hàng & hóa đơn”.</div>)}
        </div>
        <div className="shrink-0 border-t border-slate-100 bg-white px-6 py-4"><button disabled={paying} className="w-full rounded-xl bg-blue-600 py-3 font-extrabold text-white hover:bg-blue-700 disabled:opacity-60">{paying ? "Đang xử lý..." : "Xác nhận đã thanh toán"}</button></div>
      </motion.form></motion.div>}</AnimatePresence>
      <AnimatePresence>{success && <SaleSuccessModal order={success} storeName={user.storeName} onClose={() => setSuccess(null)} />}</AnimatePresence>
    </div>
  );
}
