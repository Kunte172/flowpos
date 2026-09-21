import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, RefreshCw, ShoppingCart, Trash2, X } from "lucide-react";
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import SaleSuccessModal from "../components/SaleSuccessModal";
import CheckoutDiscountModal from "../components/CheckoutDiscountModal";
import SearchField from "../components/SearchField";
import { useApp } from "../store/AppContext";
import { money } from "../utils/format";
import { announceSaleCompleted } from "../utils/deviceNotifications";
import { calculateCheckoutTotals } from "../utils/discounts";
import { normalizeSearch, searchRelevance } from "../utils/search";
import { buildVietQrUrl } from "../utils/vietqr";
import { formatQuantity, roundQuantity, unitOptions } from "../utils/units";

function createRequestKey() {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  return `sale-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function scrollCartToEnd(element, behavior = "smooth") {
  if (!element) return;
  element.scrollTo({ top: element.scrollHeight, behavior });
}

const ProductGrid = memo(function ProductGrid({ products, query, addToCart }) {
  const deferredQuery = useDeferredValue(query);
  const [visibleCount, setVisibleCount] = useState(40);
  const filtered = useMemo(() => {
    const activeProducts = products.filter((product) => product.isForSale !== false);
    if (!deferredQuery.trim()) return activeProducts;
    return activeProducts
      .map((product) => ({ product, score: searchRelevance({ primary: product.name, code: product.sku, fields: [product.category, product.unit, product.secondaryUnit] }, deferredQuery) }))
      .filter(({ score }) => score >= 0)
      .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name, "vi", { numeric: true, sensitivity: "base" }))
      .map(({ product }) => product);
  }, [deferredQuery, products]);

  useEffect(() => { setVisibleCount(40); }, [deferredQuery]);
  const visibleProducts = filtered.slice(0, visibleCount);

  return <>
    <div className="mt-3 grid min-w-0 grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2.5 sm:gap-3">
    {visibleProducts.map((product) => <button key={product.id} disabled={product.stock <= 0} onClick={() => addToCart(product)} className="flex min-h-36 min-w-0 w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm transition active:scale-[.98] hover:border-blue-200 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-40">
      <div className="flex w-full items-start justify-between gap-2"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600"><ShoppingCart size={17} /></span><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${product.stock <= product.minStock ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{product.stock > 0 ? `Còn ${formatQuantity(product.stock)} ${product.unit}` : "Hết hàng"}</span></div>
      <p className="mt-3 line-clamp-2 min-h-10 break-words text-[13px] font-extrabold leading-5 text-slate-900 sm:text-sm">{product.name}</p>
      <p className="mt-auto truncate pt-3 text-right text-base font-extrabold text-blue-700 sm:text-lg">{money(product.price)}<small className="ml-1 text-[10px] font-bold text-slate-400">/{product.unit}</small></p>
    </button>)}
    {!filtered.length && <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center text-sm font-semibold text-slate-500">Không có sản phẩm đang kinh doanh phù hợp.</div>}
    </div>
    {visibleCount < filtered.length && <button type="button" onClick={() => setVisibleCount((count) => count + 40)} className="mx-auto mt-5 block rounded-xl border border-blue-200 bg-white px-5 py-2.5 text-sm font-extrabold text-blue-700 shadow-sm">Xem thêm {Math.min(40, filtered.length - visibleCount)} sản phẩm</button>}
  </>;
});

function QuantityControl({ item, draft, error, onInput, onStep }) {
  return <div className="min-w-0">
    <div className={`flex w-fit items-center overflow-hidden rounded-lg border bg-white ${error ? "border-rose-400 ring-2 ring-rose-100" : "border-slate-200"}`}>
      <button type="button" aria-label="Giảm số lượng" className="grid size-9 place-items-center text-slate-600 hover:bg-slate-100" onClick={() => onStep(item, -1)}><Minus size={14} /></button>
      <input type="number" inputMode="decimal" min="0.001" max={item.stock} step="0.001" aria-label={`Số lượng ${item.name}`} aria-invalid={Boolean(error)} value={draft ?? item.quantity} onFocus={(event) => event.currentTarget.select()} onWheel={(event) => event.currentTarget.blur()} onChange={(event) => onInput(item, event.target.value)} className="h-9 w-16 border-x border-slate-200 bg-white px-1 text-center text-sm font-extrabold outline-none" />
      <button type="button" aria-label="Tăng số lượng" className="grid size-9 place-items-center text-slate-600 hover:bg-slate-100" onClick={() => onStep(item, 1)}><Plus size={14} /></button>
    </div>
    {error && <p role="alert" className="mt-1.5 max-w-48 text-[11px] font-bold leading-4 text-rose-600">{error}</p>}
  </div>;
}

function CartLineCard({ item, draft, error, onInput, onStep, onUnitChange, onRemove, compact = false }) {
  const options = unitOptions(item);
  return <div className="rounded-xl bg-slate-50 p-3"><div className="flex justify-between gap-3"><div className="min-w-0"><p className={`${compact ? "truncate" : ""} text-sm font-bold`}>{item.name}</p><p className="text-xs text-slate-500">{money(item.price)}/{item.unit} · Tồn {formatQuantity(item.stock)} {item.unit}</p></div><button aria-label={`Xóa ${item.name}`} onClick={() => onRemove(item)} className="shrink-0 text-slate-400 hover:text-rose-600"><Trash2 size={compact ? 17 : 16} /></button></div>
    {options.length > 1 && <label className="mt-2 flex items-center gap-2 text-[11px] font-bold text-slate-500"><span>Đơn vị bán</span><select value={item.unit} onChange={(event) => onUnitChange(item, event.target.value)} className="h-8 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-extrabold text-blue-700">{options.map((option) => <option key={option.unit} value={option.unit}>{option.unit}{option.factor !== 1 ? ` (1 ${item.baseUnit} = ${formatQuantity(option.factor)} ${option.unit})` : ""}</option>)}</select></label>}
    <div className="mt-3 flex items-start justify-between gap-3"><QuantityControl item={item} draft={draft} error={error} onInput={onInput} onStep={onStep} /><strong className="pt-2 text-sm">{money(Math.round(item.price * item.quantity))}</strong></div>
  </div>;
}

export default function PosPage({ sidebarOpen = false, closeSidebar }) {
  const { user } = useAuth();
  const { products, customers, paymentSettings, cart, addToCart, changeQuantity, changeCartUnit, checkout } = useApp();
  const [query, setQuery] = useState("");
  const [showCheckout, setShowCheckout] = useState(false);
  const [showDiscountReview, setShowDiscountReview] = useState(false);
  const [showMobileCart, setShowMobileCart] = useState(false);
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerId, setCustomerId] = useState(null);
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerSuggestionsOpen, setCustomerSuggestionsOpen] = useState(false);
  const [success, setSuccess] = useState(null);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [quantityDrafts, setQuantityDrafts] = useState({});
  const [quantityErrors, setQuantityErrors] = useState({});
  const [itemDiscounts, setItemDiscounts] = useState({});
  const [discountType, setDiscountType] = useState("NONE");
  const [discountValue, setDiscountValue] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("Tiền mặt");
  const [qrRevision, setQrRevision] = useState(0);
  const [cartScrollRevision, setCartScrollRevision] = useState(0);
  const checkoutRequestKey = useRef(createRequestKey());
  const desktopCartListRef = useRef(null);
  const mobileCartListRef = useRef(null);
  const deferredCustomerQuery = useDeferredValue(customerQuery);
  const checkoutTotals = calculateCheckoutTotals(cart, itemDiscounts, discountType, discountValue);
  const { grossSubtotal: subtotal, itemDiscountAmount, orderDiscountAmount: discountAmount, total: grandTotal } = checkoutTotals;
  const orderDiscountType = discountType === "FINAL_TOTAL" ? "AMOUNT" : discountType;
  const numericDiscount = discountType === "FINAL_TOTAL"
    ? discountAmount
    : Math.max(0, Math.floor(Number(discountValue) || 0));
  const checkoutQrUrl = buildVietQrUrl(paymentSettings, grandTotal, "THANH TOAN FLOWPOS");
  const refreshedQrUrl = checkoutQrUrl ? `${checkoutQrUrl}&refresh=${qrRevision}` : "";
  const hasQuantityErrors = Object.values(quantityErrors).some(Boolean);

  useEffect(() => {
    if (!cartScrollRevision) return undefined;
    const frame = window.requestAnimationFrame(() => {
      scrollCartToEnd(desktopCartListRef.current);
      scrollCartToEnd(mobileCartListRef.current);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [cartScrollRevision]);

  useEffect(() => {
    if (!showMobileCart) return undefined;
    const frame = window.requestAnimationFrame(() => scrollCartToEnd(mobileCartListRef.current, "auto"));
    return () => window.cancelAnimationFrame(frame);
  }, [showMobileCart]);

  const customerSuggestions = useMemo(() => {
    const keyword = normalizeSearch(deferredCustomerQuery);
    if (!keyword) return [];
    return customers
      .map((customer) => ({ customer, score: searchRelevance({ primary: customer.name, fields: [customer.phone, customer.group] }, deferredCustomerQuery) }))
      .filter(({ score }) => score >= 0)
      .sort((a, b) => {
        const aStarts = normalizeSearch(a.customer.name).startsWith(keyword) ? 1 : 0;
        const bStarts = normalizeSearch(b.customer.name).startsWith(keyword) ? 1 : 0;
        return b.score - a.score || bStarts - aStarts || (b.customer.totalSpent || 0) - (a.customer.totalSpent || 0) || a.customer.name.localeCompare(b.customer.name, "vi");
      })
      .map(({ customer }) => customer)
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
        discountType: orderDiscountType,
        discountValue: numericDiscount,
        itemDiscounts: checkoutTotals.lines.map((line) => ({
          productId: line.id,
          unitPrice: line.finalUnitPrice,
          priceReference: line.priceReference,
          discountType: line.discountType,
          discountValue: line.discountValue,
        })),
      });
      setShowCheckout(false);
      setCustomerQuery("");
      setCustomerId(null);
      setCustomerPhone("");
      setCustomerSuggestionsOpen(false);
      setDiscountValue(0);
      setDiscountType("NONE");
      setItemDiscounts({});
      setPaymentMethod("Tiền mặt");
      setQuantityDrafts({});
      setQuantityErrors({});
      checkoutRequestKey.current = createRequestKey();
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

  const updateCartQuantity = (item, rawValue) => {
    setQuantityDrafts((current) => ({ ...current, [item.id]: rawValue }));
    const normalizedRaw = String(rawValue).replace(",", ".");
    const value = Number(normalizedRaw);
    let error = "";
    if (!/^\d+(?:\.\d{0,3})?$/.test(normalizedRaw) || !Number.isFinite(value) || value < 0.001) error = "Số lượng phải lớn hơn 0 và có tối đa 3 số thập phân.";
    else if (value > Number(item.stock) + 0.0001) error = `Chỉ còn ${formatQuantity(item.stock)} ${item.unit || "sản phẩm"} trong kho.`;
    setQuantityErrors((current) => ({ ...current, [item.id]: error }));
    if (!error) {
      setQuantityDrafts((current) => { const next = { ...current }; delete next[item.id]; return next; });
      changeQuantity(item.id, roundQuantity(value - Number(item.quantity)));
    }
  };

  const removeCartItem = (item) => {
    changeQuantity(item.id, -item.quantity);
    setQuantityDrafts((current) => { const next = { ...current }; delete next[item.id]; return next; });
    setQuantityErrors((current) => { const next = { ...current }; delete next[item.id]; return next; });
  };

  const stepCartQuantity = (item, delta) => {
    const next = roundQuantity(Number(item.quantity) + delta);
    if (next < 0.001) removeCartItem(item);
    else updateCartQuantity(item, String(next));
  };

  const selectCartUnit = (item, unit) => {
    changeCartUnit(item.id, unit);
    setQuantityDrafts((current) => { const next = { ...current }; delete next[item.id]; return next; });
    setQuantityErrors((current) => { const next = { ...current }; delete next[item.id]; return next; });
    setItemDiscounts((current) => { const next = { ...current }; delete next[item.id]; return next; });
  };

  const addProductToCart = useCallback((product) => {
    addToCart(product);
    setCartScrollRevision((revision) => revision + 1);
  }, [addToCart]);

  const openDiscountReview = () => {
    if (hasQuantityErrors) return;
    setItemDiscounts((current) => Object.fromEntries(cart.map((item) => [item.id, current[item.id] || { mode: "NONE", direction: "DECREASE", reference: "SALE_PRICE", value: 0 }])));
    setShowMobileCart(false);
    setShowCheckout(false);
    setShowDiscountReview(true);
  };

  return (
    <div className="grid min-w-0 min-h-[calc(100vh-8rem)] gap-5 pb-24 md:grid-cols-[minmax(0,1fr)_340px] md:pb-0 xl:grid-cols-[minmax(0,1fr)_390px]">
      <section className="min-w-0">
        <SearchField value={query} onChange={setQuery} ariaLabel="Tìm sản phẩm bán hàng" placeholder="Tìm tên sản phẩm..." inputClassName="h-12 rounded-2xl shadow-sm" />
        <ProductGrid products={products} query={query} addToCart={addProductToCart} />
      </section>

      <aside className="hidden h-[calc(100dvh-6.5rem)] self-start overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:sticky md:top-20 md:flex md:flex-col">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 p-5"><div><h2 className="font-extrabold">Đơn hàng hiện tại</h2><p className="text-xs text-slate-500">{cart.length} loại vật tư</p></div><ShoppingCart className="text-blue-600" /></div>
        <div ref={desktopCartListRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">{cart.length === 0 ? <div className="py-14 text-center text-slate-400"><ShoppingCart className="mx-auto mb-3" /><p className="text-sm">Chọn vật tư để bắt đầu bán hàng</p></div> : cart.map((item) => <CartLineCard key={item.id} item={item} draft={quantityDrafts[item.id]} error={quantityErrors[item.id]} onInput={updateCartQuantity} onStep={stepCartQuantity} onUnitChange={selectCartUnit} onRemove={removeCartItem} />)}</div>
        <div className="shrink-0 border-t border-slate-100 bg-white p-5"><div className="flex justify-between text-sm text-slate-500"><span>Tiền hàng</span><span>{money(subtotal)}</span></div>{itemDiscountAmount + discountAmount > 0 && <div className="mt-2 flex justify-between text-sm font-semibold text-emerald-700"><span>Chiết khấu</span><span>-{money(itemDiscountAmount + discountAmount)}</span></div>}<div className="mt-3 flex justify-between text-lg font-extrabold"><span>Khách cần trả</span><span className="text-blue-700">{money(grandTotal)}</span></div>{hasQuantityErrors && <p className="mt-3 text-xs font-bold text-rose-600">Hãy sửa số lượng vượt tồn kho trước khi thanh toán.</p>}<button disabled={!cart.length || hasQuantityErrors} onClick={openDiscountReview} className="mt-5 w-full rounded-xl bg-amber-500 py-3 text-sm font-extrabold text-white shadow-lg shadow-amber-500/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40">Thanh toán</button></div>
      </aside>

      <div className={`fixed inset-x-3 bottom-[max(.75rem,env(safe-area-inset-bottom))] z-40 transition-[left] duration-300 md:hidden ${sidebarOpen ? "left-[calc(17rem+0.75rem)]" : "left-3"}`}>
        <button type="button" onClick={() => { closeSidebar?.(); setShowMobileCart(true); }} className="flex w-full items-center gap-3 rounded-2xl bg-slate-950 px-4 py-3 text-left text-white shadow-2xl shadow-slate-950/30">
          <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-blue-600"><ShoppingCart size={19} />{cart.length > 0 && <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-amber-400 px-1 text-[10px] font-black leading-5 text-slate-950">{cart.length}</span>}</span>
          <span className="min-w-0 flex-1"><span className="block text-xs text-slate-300">Đơn hàng hiện tại</span><strong className="block truncate text-base">{cart.length ? money(grandTotal) : "Chưa chọn sản phẩm"}</strong></span>
          <span className="rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-slate-950">{cart.length ? "Xem giỏ" : "Mở giỏ"}</span>
        </button>
      </div>

      <AnimatePresence>{showMobileCart && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-60 flex items-end bg-slate-950/50 md:hidden" onClick={() => setShowMobileCart(false)}><motion.section initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "tween", duration: .22 }} onClick={(event) => event.stopPropagation()} className="flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl">
        <header className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-extrabold text-slate-950">Đơn hàng hiện tại</h2><p className="text-xs text-slate-500">{cart.length} loại vật tư</p></div><button type="button" aria-label="Đóng giỏ hàng" onClick={() => setShowMobileCart(false)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button></header>
        <div ref={mobileCartListRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">{cart.length === 0 ? <div className="py-14 text-center text-slate-400"><ShoppingCart className="mx-auto mb-3" /><p className="text-sm">Chọn sản phẩm để bắt đầu bán hàng</p></div> : cart.map((item) => <CartLineCard key={item.id} compact item={item} draft={quantityDrafts[item.id]} error={quantityErrors[item.id]} onInput={updateCartQuantity} onStep={stepCartQuantity} onUnitChange={selectCartUnit} onRemove={removeCartItem} />)}</div>
        <footer className="shrink-0 border-t border-slate-100 bg-white px-5 py-4"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">Khách cần trả</span><strong className="text-xl text-blue-700">{money(grandTotal)}</strong></div>{hasQuantityErrors && <p className="mt-2 text-xs font-bold text-rose-600">Hãy sửa số lượng vượt tồn kho trước khi thanh toán.</p>}<button type="button" disabled={!cart.length || hasQuantityErrors} onClick={openDiscountReview} className="mt-3 w-full rounded-xl bg-amber-500 py-3.5 text-sm font-extrabold text-white disabled:opacity-40">Thanh toán</button></footer>
      </motion.section></motion.div>}</AnimatePresence>

      <AnimatePresence>{showDiscountReview && <CheckoutDiscountModal cart={cart} itemDiscounts={itemDiscounts} onItemDiscountsChange={setItemDiscounts} discountType={discountType} discountValue={discountValue} onOrderDiscountChange={(type, value) => { setDiscountType(type); setDiscountValue(value); }} onClose={() => setShowDiscountReview(false)} onContinue={() => { setShowDiscountReview(false); setShowCheckout(true); }} />}</AnimatePresence>

      <AnimatePresence>{showCheckout && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-60 grid place-items-center bg-slate-950/50 p-3 sm:p-4"><motion.form onSubmit={pay} initial={{ scale: .96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .96, opacity: 0 }} className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-white shadow-2xl sm:max-h-[calc(100dvh-2rem)]">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-6 py-5"><div><h2 className="text-xl font-extrabold">Xác nhận thanh toán</h2><p className="mt-1 text-sm text-slate-500">Khách cần trả {money(grandTotal)}</p></div><button type="button" className="rounded-lg p-2 hover:bg-slate-100" onClick={() => setShowCheckout(false)}><X /></button></div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6">
        <label className="relative mt-6 block text-sm font-bold">Tên khách hàng
          <input name="customer" autoComplete="off" value={customerQuery} onFocus={() => setCustomerSuggestionsOpen(true)} onChange={(e) => { setCustomerQuery(e.target.value); setCustomerId(null); setCustomerSuggestionsOpen(true); }} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 pr-11 font-normal" placeholder="Khách lẻ" />
          {customerQuery && <button type="button" title="Xóa tìm kiếm khách hàng" aria-label="Xóa tìm kiếm khách hàng" onClick={() => { setCustomerQuery(""); setCustomerId(null); setCustomerPhone(""); setCustomerSuggestionsOpen(false); }} className="absolute right-1.5 top-8 grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100"><X size={16} /></button>}
          {customerSuggestionsOpen && customerSuggestions.length > 0 && <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">{customerSuggestions.map((customer) => <button key={customer.id} type="button" onMouseDown={(event) => { event.preventDefault(); selectCustomer(customer); }} className="flex w-full items-center justify-between gap-3 border-b border-slate-100 px-3 py-2.5 text-left last:border-0 hover:bg-blue-50"><span><span className="block text-sm font-bold text-slate-800">{customer.name}</span><span className="block text-xs font-normal text-slate-400">{customer.phone || "Chưa có số điện thoại"}</span></span><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">{customer.group}</span></button>)}</div>}
        </label>
        <label className="mt-4 block text-sm font-bold">Số điện thoại khách hàng<input name="customerPhone" value={customerPhone} onChange={(event) => { setCustomerPhone(event.target.value); setCustomerId(null); }} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" placeholder="Tự điền khi chọn khách đã có" /></label>
        <div className="mt-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm"><div className="flex justify-between text-slate-600"><span>Tiền hàng</span><strong>{money(subtotal)}</strong></div><div className="mt-2 flex justify-between text-emerald-700"><span>Tổng chiết khấu</span><strong>-{money(itemDiscountAmount + discountAmount)}</strong></div><div className="mt-3 flex justify-between border-t border-emerald-100 pt-3"><strong>Khách cần trả</strong><strong className="text-lg text-blue-700">{money(grandTotal)}</strong></div><button type="button" onClick={() => { setShowCheckout(false); setShowDiscountReview(true); }} className="mt-3 w-full rounded-xl border border-emerald-200 bg-white py-2.5 text-xs font-extrabold text-emerald-800">Chỉnh lại giá & chiết khấu</button></div>
        <label className="mt-4 block text-sm font-bold">Phương thức<select name="payment" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal"><option>QR ngân hàng</option><option>Tiền mặt</option></select></label>
        {paymentError && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{paymentError}</p>}
        {paymentMethod === "QR ngân hàng" && (refreshedQrUrl ? <div className="mt-5 rounded-2xl bg-blue-50 p-4 text-center text-blue-700"><img key={qrRevision} src={refreshedQrUrl} alt="Mã VietQR thanh toán" className="mx-auto max-h-80 w-full rounded-xl object-contain" /><p className="mt-2 text-xs font-bold">VietQR đã điền sẵn {money(grandTotal)}</p><button type="button" onClick={() => setQrRevision((value) => value + 1)} className="mx-auto mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-extrabold text-blue-700 shadow-sm"><RefreshCw size={15} /> Làm mới QR</button></div> : <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-center text-sm font-semibold text-amber-800">Chưa cấu hình VietQR. Chủ cửa hàng hoặc Admin cấu hình tại “Nhân viên & quyền”.</div>)}
        </div>
        <div className="shrink-0 border-t border-slate-100 bg-white px-6 py-4"><button disabled={paying} className="w-full rounded-xl bg-blue-600 py-3 font-extrabold text-white hover:bg-blue-700 disabled:opacity-60">{paying ? "Đang xử lý..." : "Xác nhận đã thanh toán"}</button></div>
      </motion.form></motion.div>}</AnimatePresence>
      <AnimatePresence>{success && <SaleSuccessModal order={success} storeName={user.storeName} sellerName={user.fullName} paymentSettings={paymentSettings} onClose={() => setSuccess(null)} />}</AnimatePresence>
    </div>
  );
}
