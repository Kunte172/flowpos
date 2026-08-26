import { Eye, EyeOff, FileBadge2, FilePlus2, FileText, Filter, Printer, QrCode, ReceiptText, RefreshCw, Search, Settings, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import VietQrSettingsModal from "../components/VietQrSettingsModal";
import EInvoiceDraftModal from "../components/EInvoiceDraftModal";
import { useApp } from "../store/AppContext";
import { money, shortDate } from "../utils/format";
import { buildVietQrUrl } from "../utils/vietqr";

const statuses = ["Đang xử lý", "Đang giao", "Đã thanh toán", "Đã hủy"];

function discountLabel(order) {
  if (!order.discountAmount) return "Không có";
  if (order.discountType === "PERCENT") return `${order.discountValue}%`;
  return money(order.discountValue);
}

export default function InvoicesPage({ navigate }) {
  const { orders, deleteOrder, updateOrderStatus, paymentSettings, updatePaymentSettings, saveEInvoiceDraft } = useApp();
  const { user, can } = useAuth();
  const canDelete = can(PERMISSIONS.ORDERS_DELETE);
  const canUpdate = can(PERMISSIONS.ORDERS_UPDATE);
  const canManagePayment = can(PERMISSIONS.PAYMENT_SETTINGS_MANAGE);
  const canManageEInvoice = can(PERMISSIONS.E_INVOICE_MANAGE);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Tất cả");
  const [showSettings, setShowSettings] = useState(false);
  const [selectedId, setSelectedId] = useState(orders[0]?.id || "");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [showQr, setShowQr] = useState(false);
  const [qrRevision, setQrRevision] = useState(0);
  const [showEInvoice, setShowEInvoice] = useState(false);

  const filtered = useMemo(() => orders.filter((order) =>
    (filter === "Tất cả" || order.status === filter)
    && `${order.id} ${order.customer}`.toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi"))), [filter, orders, query]);
  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedOrders = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => { setPage(1); }, [filter, query]);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  useEffect(() => {
    if (!filtered.some((order) => order.id === selectedId)) setSelectedId(filtered[0]?.id || "");
  }, [filtered, selectedId]);

  useEffect(() => { setShowQr(false); setQrRevision(0); setShowEInvoice(false); }, [selectedId]);

  useEffect(() => {
    if (pagedOrders.length && !pagedOrders.some((order) => order.id === selectedId)) setSelectedId(pagedOrders[0].id);
  }, [page]);

  const selected = useMemo(() => filtered.find((order) => order.id === selectedId) || filtered[0], [filtered, selectedId]);
  const vietQrUrl = selected ? buildVietQrUrl(paymentSettings, selected.total, selected.id) : "";
  const refreshedQrUrl = vietQrUrl ? `${vietQrUrl}&refresh=${qrRevision}` : "";

  const removeInvoice = async () => {
    if (!selected || !window.confirm(`Xóa hóa đơn ${selected.id}?\n\nNếu hóa đơn chưa hủy, số lượng hàng sẽ được hoàn lại kho. Có thể hoàn tác trong Nhật ký hoạt động.`)) return;
    setDeleting(true);
    setError("");
    try {
      await deleteOrder(selected.id);
    } catch (requestError) {
      setError(requestError.message || "Không xóa được hóa đơn.");
    } finally {
      setDeleting(false);
    }
  };

  return <div className="space-y-5">
    <div className="print-hidden flex items-center gap-2"><button onClick={() => navigate("pos")} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-extrabold text-white"><FilePlus2 size={16} /> Tạo hóa đơn</button>{canManagePayment && <button onClick={() => setShowSettings(true)} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-xs font-bold text-blue-700"><Settings size={16} /> VietQR</button>}</div>
    {error && <div role="alert" className="print-hidden rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}

    <div className="grid gap-5 xl:grid-cols-[340px_1fr]">
      <aside className="print-hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4"><p className="font-extrabold text-slate-900">Danh sách đơn hàng</p><p className="mt-1 text-xs text-slate-500">{filtered.length}/{orders.length} đơn đang hiển thị</p><label className="relative mt-3 block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm" placeholder="Mã đơn hoặc khách hàng" /></label><label className="relative mt-2 block"><Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><select value={filter} onChange={(event) => setFilter(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm"><option>Tất cả</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label></div>
        <div className="max-h-[70vh] overflow-y-auto p-2">
          {pagedOrders.map((order) => <button key={order.id} onClick={() => setSelectedId(order.id)} className={`mb-2 flex w-full items-start gap-3 rounded-xl p-3 text-left transition ${selected?.id === order.id ? "bg-blue-50 ring-1 ring-blue-200" : "hover:bg-slate-50"}`}><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${selected?.id === order.id ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"}`}><ReceiptText size={17} /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold text-slate-800">{order.id}</span><span className="mt-1 block truncate text-xs text-slate-500">{order.customer} · {shortDate(order.createdAt)}</span><span className="mt-1 block text-sm font-bold text-blue-700">{money(order.total)}</span></span><Eye size={16} className="mt-1 shrink-0 text-slate-400" /></button>)}
          {!filtered.length && <div className="py-12 text-center text-sm text-slate-500"><FileText className="mx-auto mb-3 text-slate-300" />Không có đơn hàng phù hợp.</div>}
        </div>
        {filtered.length > pageSize && <div className="flex items-center justify-between border-t border-slate-100 px-3 py-3 text-xs"><button disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 px-2.5 py-2 font-bold disabled:opacity-40">Trước</button><span className="font-bold text-slate-500">{page}/{totalPages}</span><button disabled={page === totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 px-2.5 py-2 font-bold disabled:opacity-40">Sau</button></div>}
      </aside>

      <section className="invoice-print-root overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {selected ? <>
          <div className="print-hidden flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><div><p className="font-extrabold text-slate-900">Chi tiết {selected.id}</p><p className="text-xs text-slate-500">Bấm in để tạo bản giấy hoặc lưu PDF từ trình duyệt</p></div><div className="flex flex-wrap gap-2">{canManageEInvoice && <button onClick={() => setShowEInvoice(true)} className="inline-flex items-center gap-2 rounded-xl border border-violet-200 px-4 py-2.5 text-sm font-bold text-violet-700"><FileBadge2 size={17} /> HĐ điện tử</button>}<button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white"><Printer size={17} /> In hóa đơn</button>{canDelete && <button disabled={deleting} onClick={removeInvoice} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"><Trash2 size={17} /> {deleting ? "Đang xóa..." : "Xóa"}</button>}</div></div>

          <article className="p-6 sm:p-8">
            <div className="flex justify-between gap-4"><div><p className="text-xl font-black tracking-tight text-blue-700">FLOWPOS</p><p className="mt-1 font-bold text-slate-800">{user.storeName}</p><p className="mt-1 text-xs text-slate-500">HÓA ĐƠN BÁN HÀNG</p></div><div className="text-right"><p className="text-xs text-slate-400">Mã hóa đơn</p><p className="mt-1 font-extrabold text-slate-900">{selected.id}</p><p className="mt-1 text-xs text-slate-500">{shortDate(selected.createdAt)}</p></div></div>

            <div className="mt-6 grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-3"><div><p className="text-xs text-slate-400">Khách hàng</p><p className="mt-1 font-bold">{selected.customer}</p></div><div><p className="text-xs text-slate-400">Thanh toán</p><p className="mt-1 font-bold">{selected.payment}</p></div><div><p className="text-xs text-slate-400">Trạng thái</p><select disabled={!canUpdate} value={selected.status} onChange={(event) => updateOrderStatus(selected.id, event.target.value)} className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold disabled:bg-slate-100">{statuses.map((status) => <option key={status}>{status}</option>)}</select></div></div>

            <div className="mt-6 overflow-x-auto"><table className="w-full min-w-140 text-left text-sm"><thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Sản phẩm</th><th className="px-3 py-3 text-right">Đơn giá</th><th className="px-3 py-3 text-right">SL</th><th className="px-3 py-3 text-right">Thành tiền</th></tr></thead><tbody>{selected.items?.map((item) => <tr key={`${selected.id}-${item.id}`} className="border-b border-slate-100"><td className="px-3 py-3 font-semibold text-slate-800">{item.name}</td><td className="px-3 py-3 text-right text-slate-600">{money(item.price)}</td><td className="px-3 py-3 text-right font-bold">{item.quantity}</td><td className="px-3 py-3 text-right font-bold">{money(item.subtotal ?? item.price * item.quantity)}</td></tr>)}</tbody></table></div>

            <div className="ml-auto mt-6 max-w-sm space-y-3"><div className="flex justify-between text-sm text-slate-600"><span>Tạm tính</span><span>{money(selected.subtotal ?? selected.total)}</span></div><div className="flex justify-between text-sm text-emerald-700"><span>Chiết khấu ({discountLabel(selected)})</span><strong>-{money(selected.discountAmount || 0)}</strong></div><div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold"><span>Tổng thanh toán</span><span className="text-blue-700">{money(selected.total)}</span></div></div>

            {vietQrUrl ? <div className="mx-auto mt-8 max-w-sm text-center"><div className="print-hidden flex flex-wrap justify-center gap-2"><button type="button" onClick={() => setShowQr((value) => !value)} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-extrabold text-blue-700">{showQr ? <EyeOff size={17} /> : <QrCode size={17} />} {showQr ? "Ẩn QR" : "Hiện QR"}</button>{showQr && <button type="button" onClick={() => setQrRevision((value) => value + 1)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-extrabold text-slate-600"><RefreshCw size={17} /> Làm mới</button>}</div>{showQr && <div className="mt-3 rounded-2xl border border-blue-100 bg-blue-50 p-4"><p className="font-extrabold text-blue-900">Quét VietQR để thanh toán</p><img key={qrRevision} src={refreshedQrUrl} alt={`VietQR ${selected.id}`} className="mx-auto mt-3 max-h-96 w-full rounded-xl object-contain" /><p className="mt-2 text-xs text-blue-700">Nội dung: {selected.id} · {money(selected.total)}</p></div>}</div> : <div className="print-hidden mt-8 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">Chưa cấu hình tài khoản VietQR cho cửa hàng.</div>}

            <p className="mt-10 border-t border-dashed border-slate-300 pt-5 text-center text-xs text-slate-500">Cảm ơn quý khách đã mua hàng!</p>
          </article>
        </> : <div className="grid min-h-80 place-items-center p-8 text-center text-slate-500"><div><FileText className="mx-auto mb-3 text-slate-300" size={42} /><p className="font-bold">Chưa có hóa đơn để hiển thị</p></div></div>}
      </section>
    </div>
    {showSettings && <VietQrSettingsModal settings={paymentSettings} onClose={() => setShowSettings(false)} onSave={updatePaymentSettings} />}
    {showEInvoice && selected && <EInvoiceDraftModal order={selected} onClose={() => setShowEInvoice(false)} onSave={saveEInvoiceDraft} />}
  </div>;
}
