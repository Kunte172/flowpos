import { Bell, BellRing, CheckCheck, FileClock, Landmark, PackageX, ReceiptText, RefreshCw, ShoppingBag, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import { useApp } from "../store/AppContext";
import { deviceNotificationPermission, requestDeviceNotificationPermission, SALE_COMPLETED_EVENT } from "../utils/deviceNotifications";
import { money, shortDate } from "../utils/format";

function signature(items) {
  return items.map((item) => `${item.id}:${item.stock ?? item.status ?? ""}`).sort().join("|");
}

export default function NotificationCenter({ navigate }) {
  const { user, can } = useAuth();
  const { products, orders, paymentSettings, refresh, loading } = useApp();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState([]);
  const [saleEvents, setSaleEvents] = useState([]);
  const [devicePermission, setDevicePermission] = useState(() => deviceNotificationPermission());
  const rootRef = useRef(null);
  const identity = `${user.storeId || user.storeName}.${user.id}`;
  const storageKey = `flowpos.notifications.seen.${identity}`;
  const saleStorageKey = `flowpos.notifications.sales.${identity}`;

  useEffect(() => {
    try { setSeen(JSON.parse(localStorage.getItem(storageKey) || "[]")); } catch { setSeen([]); }
    try { setSaleEvents(JSON.parse(localStorage.getItem(saleStorageKey) || "[]")); } catch { setSaleEvents([]); }
  }, [saleStorageKey, storageKey]);

  useEffect(() => {
    const rememberSale = (event) => {
      setSaleEvents((current) => {
        const next = [event.detail, ...current.filter((item) => item.id !== event.detail.id)].slice(0, 10);
        localStorage.setItem(saleStorageKey, JSON.stringify(next));
        return next;
      });
    };
    window.addEventListener(SALE_COMPLETED_EVENT, rememberSale);
    return () => window.removeEventListener(SALE_COMPLETED_EVENT, rememberSale);
  }, [saleStorageKey]);

  const notifications = useMemo(() => {
    const activeProducts = products.filter((product) => product.isForSale !== false);
    const outOfStock = activeProducts.filter((product) => product.stock === 0);
    const lowStock = activeProducts.filter((product) => product.stock > 0 && product.stock <= product.minStock);
    const pendingOrders = orders.filter((order) => ["Đang xử lý", "Đang giao"].includes(order.status));
    const eInvoiceDrafts = orders.filter((order) => order.eInvoice?.status === "DRAFT");
    const orderPage = can(PERMISSIONS.ORDERS_VIEW) ? "orders" : "pos";
    const items = saleEvents.map((sale) => ({
      id: `sale:${sale.id}`,
      title: `Thanh toán thành công · ${sale.id}`,
      description: `${sale.customer} · ${money(sale.total)} · ${shortDate(sale.createdAt)}`,
      page: orderPage,
      icon: ReceiptText,
      tone: "bg-emerald-50 text-emerald-700",
    }));
    const stockPage = can(PERMISSIONS.INVENTORY_VIEW) ? "inventory" : "dashboard";
    if (outOfStock.length) items.push({ id: `out:${signature(outOfStock)}`, title: `${outOfStock.length} sản phẩm đã hết hàng`, description: "Mở Kho & vật tư để nhập thêm hàng.", page: stockPage, icon: PackageX, tone: "bg-rose-50 text-rose-700" });
    if (lowStock.length) items.push({ id: `low:${signature(lowStock)}`, title: `${lowStock.length} sản phẩm sắp hết`, description: "Tồn kho đã chạm ngưỡng cảnh báo.", page: stockPage, icon: TriangleAlert, tone: "bg-amber-50 text-amber-700" });
    if (pendingOrders.length && can(PERMISSIONS.ORDERS_VIEW)) items.push({ id: `orders:${signature(pendingOrders)}`, title: `${pendingOrders.length} đơn hàng cần theo dõi`, description: "Có đơn đang xử lý hoặc đang giao.", page: "orders", icon: ShoppingBag, tone: "bg-blue-50 text-blue-700" });
    if (eInvoiceDrafts.length && can(PERMISSIONS.E_INVOICE_MANAGE)) items.push({ id: `einvoice:${signature(eInvoiceDrafts)}`, title: `${eInvoiceDrafts.length} bản nháp hóa đơn điện tử`, description: "Bản nháp chưa được phát hành qua nhà cung cấp.", page: "orders", icon: FileClock, tone: "bg-violet-50 text-violet-700" });
    if (!paymentSettings.configured && can(PERMISSIONS.PAYMENT_SETTINGS_MANAGE)) items.push({ id: "vietqr:not-configured", title: "Chưa cấu hình VietQR", description: "Cấu hình tài khoản ngân hàng để tạo QR thanh toán.", page: "orders", icon: Landmark, tone: "bg-slate-100 text-slate-700" });
    return items;
  }, [can, orders, paymentSettings.configured, products, saleEvents]);

  const visibleNotifications = notifications.filter((item) => !seen.includes(item.id));
  const unread = visibleNotifications.length;
  const persistSeen = (next) => {
    const compact = [...new Set(next)].slice(-100);
    setSeen(compact);
    localStorage.setItem(storageKey, JSON.stringify(compact));
  };
  const openNotification = (item) => {
    persistSeen([...seen, item.id]);
    if (item.id.startsWith("sale:")) {
      const saleId = item.id.slice(5);
      setSaleEvents((current) => {
        const next = current.filter((sale) => sale.id !== saleId);
        localStorage.setItem(saleStorageKey, JSON.stringify(next));
        return next;
      });
    }
    navigate(item.page);
    setOpen(false);
  };
  const dismissAll = () => {
    persistSeen([...seen, ...visibleNotifications.map((item) => item.id)]);
    setSaleEvents([]);
    localStorage.setItem(saleStorageKey, "[]");
  };
  const enableDeviceNotifications = async () => {
    const permission = await requestDeviceNotificationPermission();
    setDevicePermission(permission);
  };

  useEffect(() => {
    if (!open) return undefined;
    setDevicePermission(deviceNotificationPermission());
    const close = (event) => {
      if (event.key === "Escape" || (event.type === "pointerdown" && !rootRef.current?.contains(event.target))) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return <div ref={rootRef} className="relative">
    <button type="button" aria-label={`Thông báo${unread ? `, ${unread} chưa đọc` : ""}`} aria-expanded={open} onClick={() => setOpen((value) => !value)} className={`relative grid size-10 place-items-center rounded-xl border transition ${open ? "border-blue-200 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500 hover:text-blue-600"}`}>
      <Bell size={19} />
      {unread > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold leading-5 text-white ring-2 ring-white">{unread > 9 ? "9+" : unread}</span>}
    </button>
    {open && <section className="fixed inset-x-3 top-20 z-80 max-h-[calc(100dvh-6rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-auto sm:right-0 sm:top-12 sm:w-96" aria-label="Trung tâm thông báo">
      <header className="flex items-center gap-3 border-b border-slate-100 px-4 py-3"><div><h2 className="font-extrabold text-slate-900">Thông báo</h2><p className="text-xs text-slate-500">{unread} thông báo mới</p></div><button type="button" onClick={() => refresh()} disabled={loading} title="Làm mới dữ liệu" className="ml-auto rounded-lg border border-slate-200 p-2 text-slate-500 disabled:opacity-40"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></button>{unread > 0 && <button type="button" onClick={dismissAll} title="Đánh dấu đã đọc và xóa" className="rounded-lg border border-slate-200 p-2 text-emerald-700"><CheckCheck size={16} /></button>}</header>
      <div className="max-h-[calc(100dvh-13rem)] overflow-y-auto overscroll-contain p-2 sm:max-h-96">{visibleNotifications.map((item) => { const Icon = item.icon; return <button type="button" key={item.id} onClick={() => openNotification(item)} className="flex w-full items-start gap-3 rounded-xl p-3 text-left hover:bg-slate-50"><span className={`grid size-10 shrink-0 place-items-center rounded-xl ${item.tone}`}><Icon size={18} /></span><span className="min-w-0 flex-1"><strong className="text-sm text-slate-900">{item.title}</strong><span className="mt-1 block text-xs leading-5 text-slate-500">{item.description}</span></span></button>; })}{!visibleNotifications.length && <div className="px-5 py-10 text-center"><CheckCheck className="mx-auto text-emerald-500" /><p className="mt-3 text-sm font-bold text-slate-700">Không có thông báo mới</p><p className="mt-1 text-xs text-slate-500">Thông báo đã đọc sẽ tự động được xóa khỏi danh sách.</p></div>}</div>
      <footer className="border-t border-slate-100 p-3">
        {devicePermission === "default" && <button type="button" onClick={enableDeviceNotifications} className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-extrabold text-white"><BellRing size={16} /> Bật thông báo trên thiết bị</button>}
        {devicePermission === "granted" && <p className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700"><CheckCheck size={16} /> Đã bật thông báo giao dịch trên thiết bị</p>}
        {devicePermission === "denied" && <p className="rounded-xl bg-amber-50 px-3 py-2.5 text-center text-xs font-semibold text-amber-800">Thông báo đang bị chặn. Hãy cho phép trong cài đặt của trình duyệt hoặc ứng dụng.</p>}
        {devicePermission === "unsupported" && <p className="rounded-xl bg-slate-50 px-3 py-2.5 text-center text-xs font-semibold text-slate-500">Thiết bị này chưa hỗ trợ thông báo web an toàn.</p>}
      </footer>
    </section>}
  </div>;
}
