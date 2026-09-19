import { Eye, EyeOff, FilePlus2, FileText, Filter, Printer, QrCode, ReceiptText, RefreshCw, Trash2 } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { apiFetch } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import InvoiceDocument from "../components/InvoiceDocument";
import InvoicePrintDialog from "../components/InvoicePrintDialog";
import SearchField from "../components/SearchField";
import { useApp } from "../store/AppContext";
import { money, shortDate } from "../utils/format";
import { buildVietQrUrl } from "../utils/vietqr";
import { searchRelevance } from "../utils/search";

const statuses = ["Đã hoàn thành", "Đã trả hàng"];

export default function InvoicesPage({ navigate }) {
  const { orders, deleteOrder, updateOrderStatus, paymentSettings } = useApp();
  const { user, can } = useAuth();
  const canDelete = can(PERMISSIONS.ORDERS_DELETE);
  const canUpdate = can(PERMISSIONS.ORDERS_UPDATE);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [remoteOrders, setRemoteOrders] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [filter, setFilter] = useState("Đã hoàn thành");
  const [selectedId, setSelectedId] = useState(orders[0]?.id || "");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [showQr, setShowQr] = useState(false);
  const [qrRevision, setQrRevision] = useState(0);
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);

  const searchActive = Boolean(deferredQuery.trim());
  const sourceOrders = searchActive ? remoteOrders : orders;
  const filtered = useMemo(() => sourceOrders
    .map((order) => ({ order, score: searchRelevance({ primary: order.customer, code: order.id, fields: [order.payment, order.status] }, deferredQuery) }))
    .filter(({ order, score }) => order.status === filter && score >= 0)
    .sort((a, b) => b.score - a.score || new Date(b.order.createdAt) - new Date(a.order.createdAt))
    .map(({ order }) => order), [deferredQuery, filter, sourceOrders]);
  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pagedOrders = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => { setPage(1); }, [filter, query]);
  useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  useEffect(() => {
    const search = deferredQuery.trim();
    if (!search) {
      setRemoteOrders([]);
      setSearching(false);
      setSearchError("");
      return undefined;
    }
    let active = true;
    setSearching(true);
    setSearchError("");
    const timer = window.setTimeout(async () => {
      try {
        const data = await apiFetch(`/api/orders?search=${encodeURIComponent(search)}`);
        if (active) setRemoteOrders(data.orders || []);
      } catch (requestError) {
        if (active) {
          setRemoteOrders([]);
          setSearchError(requestError.message || "Không tìm được hóa đơn.");
        }
      } finally {
        if (active) setSearching(false);
      }
    }, 180);
    return () => { active = false; window.clearTimeout(timer); };
  }, [deferredQuery]);

  useEffect(() => {
    if (!filtered.some((order) => order.id === selectedId)) setSelectedId(filtered[0]?.id || "");
  }, [filtered, selectedId]);

  useEffect(() => { setShowQr(false); setQrRevision(0); setShowPrintDialog(false); }, [selectedId]);

  useEffect(() => {
    if (pagedOrders.length && !pagedOrders.some((order) => order.id === selectedId)) setSelectedId(pagedOrders[0].id);
  }, [page]);

  const selected = useMemo(() => filtered.find((order) => order.id === selectedId) || filtered[0], [filtered, selectedId]);
  const vietQrUrl = selected ? buildVietQrUrl(paymentSettings, selected.total, selected.id) : "";
  const refreshedQrUrl = vietQrUrl ? `${vietQrUrl}&refresh=${qrRevision}` : "";

  const removeInvoice = async () => {
    if (!selected || !window.confirm(`Xóa vĩnh viễn hóa đơn ${selected.id}?\n\nHóa đơn sẽ bị loại khỏi dữ liệu và doanh thu. Hàng hóa KHÔNG được cộng lại kho. Thao tác này không thể hoàn tác.`)) return;
    setDeleting(true);
    setError("");
    try {
      await deleteOrder(selected.id);
      setRemoteOrders((current) => current.filter((order) => order.id !== selected.id));
    } catch (requestError) {
      setError(requestError.message || "Không xóa được hóa đơn.");
    } finally {
      setDeleting(false);
    }
  };

  const changeStatus = async (event) => {
    const nextStatus = event.target.value;
    if (!selected || nextStatus === selected.status) return;
    const returning = nextStatus === "Đã trả hàng";
    const confirmed = window.confirm(returning
      ? `Xác nhận trả hàng cho hóa đơn ${selected.id}?\n\nToàn bộ mặt hàng sẽ được cộng lại kho; doanh thu và số liệu khách hàng sẽ được điều chỉnh.`
      : `Chuyển hóa đơn ${selected.id} về Đã hoàn thành?\n\nHệ thống sẽ trừ lại tồn kho. Thao tác bị chặn nếu kho không đủ.`);
    if (!confirmed) return;
    setStatusUpdating(true);
    setError("");
    try {
      await updateOrderStatus(selected.id, nextStatus);
      setRemoteOrders((current) => current.map((order) => order.id === selected.id ? { ...order, status: nextStatus } : order));
    } catch (requestError) {
      setError(requestError.message || "Không cập nhật được trạng thái hóa đơn.");
    } finally {
      setStatusUpdating(false);
    }
  };

  return <div className="space-y-5">
    <div className="print-hidden flex items-center gap-2"><button onClick={() => navigate("pos")} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-extrabold text-white"><FilePlus2 size={16} /> Tạo hóa đơn</button></div>
    {(error || searchError) && <div role="alert" className="print-hidden rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error || searchError}</div>}

    <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(260px,32%)_minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)] xl:gap-5">
      <aside className="print-hidden min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:sticky md:top-24">
        <div className="border-b border-slate-100 p-4"><p className="font-extrabold text-slate-900">Danh sách đơn hàng</p><p className="mt-1 text-xs text-slate-500">{searching ? "Đang tìm toàn bộ hóa đơn..." : `${filtered.length} hóa đơn ${filter.toLocaleLowerCase("vi")}`}</p><SearchField value={query} onChange={setQuery} ariaLabel="Tìm hóa đơn" placeholder="Mã đơn hoặc khách hàng" className="mt-3" /><label className="relative mt-2 block"><Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><select value={filter} onChange={(event) => setFilter(event.target.value)} className="h-10 w-full rounded-xl border border-slate-200 pl-9 pr-3 text-sm font-bold">{statuses.map((status) => <option key={status}>{status}</option>)}</select></label></div>
        <div className="max-h-[70vh] overflow-y-auto p-2">
          {pagedOrders.map((order) => <button key={order.id} onClick={() => setSelectedId(order.id)} className={`mb-2 flex w-full items-start gap-3 rounded-xl p-3 text-left transition ${selected?.id === order.id ? "bg-blue-50 ring-1 ring-blue-200" : "hover:bg-slate-50"}`}><span className={`grid size-9 shrink-0 place-items-center rounded-lg ${selected?.id === order.id ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"}`}><ReceiptText size={17} /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold text-slate-800">{order.id}</span><span className="mt-1 block truncate text-xs text-slate-500">{order.customer} · {shortDate(order.createdAt)}</span><span className="mt-1 flex flex-wrap items-center gap-2"><strong className="text-sm text-blue-700">{money(order.total)}</strong><span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${order.status === "Đã trả hàng" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"}`}>{order.status}</span></span></span><Eye size={16} className="mt-1 shrink-0 text-slate-400" /></button>)}
          {!filtered.length && <div className="py-12 text-center text-sm text-slate-500"><FileText className="mx-auto mb-3 text-slate-300" />Không có đơn hàng phù hợp.</div>}
        </div>
        {filtered.length > pageSize && <div className="flex items-center justify-between border-t border-slate-100 px-3 py-3 text-xs"><button disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-slate-200 px-2.5 py-2 font-bold disabled:opacity-40">Trước</button><span className="font-bold text-slate-500">{page}/{totalPages}</span><button disabled={page === totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-slate-200 px-2.5 py-2 font-bold disabled:opacity-40">Sau</button></div>}
      </aside>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {selected ? <>
          <div className="print-hidden flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><div><p className="font-extrabold text-slate-900">Chi tiết {selected.id}</p><p className="text-xs text-slate-500">Xem trước A5 · Có thể chọn A4 hoặc A5 khi in</p></div><div className="flex flex-wrap gap-2">{vietQrUrl && <button type="button" onClick={() => setShowQr((value) => !value)} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-bold text-blue-700">{showQr ? <EyeOff size={17} /> : <QrCode size={17} />} {showQr ? "Ẩn QR hóa đơn" : "Hiện QR hóa đơn"}</button>}{showQr && vietQrUrl && <button type="button" onClick={() => setQrRevision((value) => value + 1)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600"><RefreshCw size={17} /> Làm mới</button>}<button onClick={() => setShowPrintDialog(true)} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white"><Printer size={17} /> In hóa đơn</button>{canDelete && <button disabled={deleting} onClick={removeInvoice} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-50"><Trash2 size={17} /> {deleting ? "Đang xóa..." : "Xóa"}</button>}</div></div>

          <div className="print-hidden flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 text-xs"><span className="font-bold text-slate-500">Trạng thái hóa đơn</span><select disabled={!canUpdate || statusUpdating} value={selected.status} onChange={changeStatus} className={`h-9 rounded-lg border px-2 text-xs font-extrabold disabled:bg-slate-100 ${selected.status === "Đã trả hàng" ? "border-amber-300 bg-amber-50 text-amber-800" : "border-emerald-300 bg-emerald-50 text-emerald-800"}`}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></div>

          <div className="invoice-a5-preview"><InvoiceDocument order={selected} storeName={user.storeName} sellerName={user.fullName} paymentSettings={paymentSettings} showInvoiceQr={showQr} invoiceQrUrl={refreshedQrUrl} /></div>
        </> : <div className="grid min-h-80 place-items-center p-8 text-center text-slate-500"><div><FileText className="mx-auto mb-3 text-slate-300" size={42} /><p className="font-bold">Chưa có hóa đơn để hiển thị</p></div></div>}
      </section>
    </div>
    <InvoicePrintDialog open={showPrintDialog} order={selected} storeName={user.storeName} sellerName={user.fullName} paymentSettings={paymentSettings} showInvoiceQr={showQr} invoiceQrUrl={refreshedQrUrl} onClose={() => setShowPrintDialog(false)} />
  </div>;
}
