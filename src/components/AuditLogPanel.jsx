import { CheckCircle2, CheckSquare2, ChevronLeft, ChevronRight, History, Info, Loader2, RefreshCw, Square, Trash2, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import { useApp } from "../store/AppContext";
import { shortDate } from "../utils/format";

const ACTION_LABELS = {
  OWNER_REGISTER: "Tạo Chủ cửa hàng",
  PRODUCT_CREATE: "Tạo sản phẩm",
  PRODUCT_CREATE_UNDO: "Hoàn tác tạo sản phẩm",
  PRODUCT_IMPORT: "Nhập sản phẩm Excel",
  PRODUCT_UPDATE: "Sửa sản phẩm",
  PRODUCT_UPDATE_UNDO: "Hoàn tác sửa sản phẩm",
  PRODUCT_DELETE: "Xóa sản phẩm",
  PRODUCT_RESTORE: "Hoàn tác xóa sản phẩm",
  STOCK_RECEIVE: "Nhập kho",
  ORDER_CREATE: "Tạo đơn hàng",
  ORDER_STATUS_UPDATE: "Đổi trạng thái đơn",
  ORDER_DELETE: "Xóa hóa đơn",
  ORDER_RESTORE: "Hoàn tác xóa hóa đơn",
  CUSTOMER_CREATE: "Tạo khách hàng",
  CUSTOMER_CREATE_UNDO: "Hoàn tác tạo khách hàng",
  CUSTOMER_UPDATE: "Sửa khách hàng",
  CUSTOMER_UPDATE_UNDO: "Hoàn tác sửa khách hàng",
  CUSTOMER_DELETE: "Xóa khách hàng",
  CUSTOMER_RESTORE: "Hoàn tác xóa khách hàng",
  VIETQR_UPDATE: "Sửa cấu hình VietQR",
  USER_CREATE: "Tạo người dùng",
  USER_UPDATE: "Sửa quyền người dùng",
  USER_PASSWORD_RESET: "Đặt lại mật khẩu",
  AUDIT_BULK_DELETE: "Xóa nhật ký hàng loạt",
  BACKUP_EXPORT: "Xuất bản sao lưu",
  LEGACY_IMPORT: "Nhập dữ liệu cũ",
};

function detailsLabel(log) {
  const details = log.details;
  if (!details || typeof details !== "object") return "";
  if (log.action === "PRODUCT_IMPORT") return `${details.total || 0} dòng · tạo ${details.created || 0} · cập nhật ${details.updated || 0} · lỗi ${details.failed || 0}`;
  if (log.action === "STOCK_RECEIVE") return `${details.total || 0} mặt hàng · tổng SL ${details.quantity || 0} · tạo ${details.created || 0} · cập nhật ${details.updated || 0}`;
  if (log.action === "ORDER_CREATE") return `${details.items || 0} mặt hàng · SL ${details.quantity || 0} · ${Number(details.total || 0).toLocaleString("vi-VN")}đ`;
  if (log.action === "AUDIT_BULK_DELETE") return `đã xóa ${details.deleted || 0} hoạt động`;
  const values = [details.name, details.code, details.sku, details.customer, details.customerName, details.fullName, details.bankName].filter(Boolean);
  if (details.total) values.push(Number(details.total).toLocaleString("vi-VN") + "đ");
  if (details.status) values.push(details.status);
  if (details.from && details.to) values.push(`${details.from} → ${details.to}`);
  return values.slice(0, 4).join(" · ");
}

export default function AuditLogPanel() {
  const { can } = useAuth();
  const { refresh } = useApp();
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [undoingId, setUndoingId] = useState(null);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [deleting, setDeleting] = useState(false);
  const [showUndoHelp, setShowUndoHelp] = useState(false);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch(`/api/audit-logs?page=${page}&pageSize=20`);
      setLogs(data.logs);
      setPagination(data.pagination);
      setSelectedIds(new Set());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(1); }, [load]);

  const undo = async (log) => {
    const target = detailsLabel(log) || log.entityType;
    if (!window.confirm(`Hoàn tác thao tác “${ACTION_LABELS[log.action] || log.action}” đối với ${target}?`)) return;
    setUndoingId(log.id);
    setError("");
    setMessage("");
    try {
      const data = await apiFetch(`/api/audit-logs/${encodeURIComponent(log.id)}/undo`, { method: "POST" });
      setMessage(`Đã khôi phục ${data.restored.name}. Thao tác hoàn tác đã được ghi vào nhật ký.`);
      await Promise.all([load(pagination.page), refresh()]);
    } catch (requestError) {
      const nextError = requestError.message || "Không hoàn tác được thao tác này.";
      await load(pagination.page);
      setError(nextError);
    } finally {
      setUndoingId(null);
    }
  };

  const toggleSelected = (id) => setSelectedIds((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const stopSelecting = () => {
    setSelectionMode(false);
    setSelectedIds(new Set());
  };

  const deleteSelected = async () => {
    if (!selectedIds.size || !window.confirm(`Xóa vĩnh viễn ${selectedIds.size} hoạt động đã chọn? Thao tác này không thể hoàn tác.`)) return;
    setDeleting(true);
    setError("");
    try {
      const data = await apiFetch("/api/audit-logs/bulk-delete", { method: "POST", body: JSON.stringify({ ids: [...selectedIds] }) });
      setMessage(`Đã xóa ${data.deleted} hoạt động. Hệ thống đã ghi lại thao tác xóa hàng loạt.`);
      stopSelecting();
      await load(pagination.page);
    } catch (requestError) {
      setError(requestError.message || "Không xóa được nhật ký đã chọn.");
    } finally {
      setDeleting(false);
    }
  };

  const allSelected = logs.length > 0 && logs.every((log) => selectedIds.has(log.id));

  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-3 py-2.5"><History size={17} className="text-violet-700" /><strong className="text-sm text-slate-800">{pagination.total} hoạt động</strong><button type="button" onClick={() => setShowUndoHelp((value) => !value)} className="grid size-8 place-items-center rounded-lg border border-slate-200 text-slate-500" title="Các hoạt động có thể hoàn tác"><Info size={15} /></button><div className="ml-auto flex items-center gap-2">{can(PERMISSIONS.AUDIT_DELETE) && !selectionMode && <button type="button" onClick={() => setSelectionMode(true)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 px-2.5 text-xs font-extrabold text-rose-700"><CheckSquare2 size={14} /> Chọn để xóa</button>}{selectionMode && <button type="button" onClick={stopSelecting} className="grid size-8 place-items-center rounded-lg border border-slate-200 text-slate-500" title="Hủy chọn"><X size={15} /></button>}<button type="button" onClick={() => load(pagination.page)} disabled={loading} className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-500 disabled:opacity-50" title="Tải lại"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></button></div></div>
    {showUndoHelp && <div className="border-b border-amber-100 bg-amber-50 px-4 py-3 text-xs font-semibold leading-5 text-amber-900"><strong>Có thể hoàn tác:</strong> tạo/sửa/xóa sản phẩm; tạo/sửa/xóa khách hàng. Hóa đơn đã xóa bị loại vĩnh viễn và không thể hoàn tác. Hệ thống chỉ cho hoàn tác bản ghi mới nhất và sẽ chặn nếu đã phát sinh đơn hàng, biến động kho hoặc trùng mã/số điện thoại.</div>}
    {selectionMode && <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50 px-3 py-2"><button type="button" onClick={() => setSelectedIds(allSelected ? new Set() : new Set(logs.map((log) => log.id)))} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700">{allSelected ? <CheckSquare2 size={15} /> : <Square size={15} />} {allSelected ? "Bỏ chọn trang" : "Chọn tất cả trang"}</button><span className="text-xs font-bold text-slate-500">Đã chọn {selectedIds.size}</span><button type="button" disabled={!selectedIds.size || deleting} onClick={deleteSelected} className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-extrabold text-white disabled:opacity-40">{deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Xóa {selectedIds.size || ""}</button></div>}
    {message && <p role="status" className="m-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{message}</p>}
    {error && <p className="m-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</p>}
    {loading && !logs.length ? <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500"><Loader2 size={18} className="animate-spin" /> Đang tải nhật ký...</div> : <div className="divide-y divide-slate-100">{logs.map((log) => <article key={log.id} className="flex min-w-0 items-center gap-2 px-3 py-2.5">{selectionMode && <button type="button" onClick={() => toggleSelected(log.id)} aria-label={selectedIds.has(log.id) ? "Bỏ chọn hoạt động" : "Chọn hoạt động"} className="grid size-8 shrink-0 place-items-center rounded-lg text-slate-500">{selectedIds.has(log.id) ? <CheckSquare2 size={17} className="text-rose-600" /> : <Square size={17} />}</button>}<span className="hidden shrink-0 text-[11px] text-slate-400 sm:inline">{shortDate(log.createdAt)}</span><span className="max-w-24 shrink-0 truncate text-xs font-bold text-slate-700 sm:max-w-36">{log.userName || "Hệ thống"}</span><span className="min-w-0 flex-1 truncate text-xs"><strong className="text-violet-700">{ACTION_LABELS[log.action] || log.action}</strong><span className="text-slate-400"> · {detailsLabel(log) || `${log.entityType}${log.entityId ? ` ${log.entityId}` : ""}`}</span></span>{!selectionMode && log.undoStatus === "AVAILABLE" && can(PERMISSIONS.AUDIT_UNDO) && <button type="button" aria-label={`Hoàn tác ${ACTION_LABELS[log.action] || log.action}`} title="Hoàn tác" disabled={undoingId === log.id} onClick={() => undo(log)} className="grid size-8 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200 disabled:opacity-50">{undoingId === log.id ? <Loader2 size={14} className="animate-spin" /> : <Undo2 size={15} />}</button>}{!selectionMode && log.undoStatus === "RESTORED" && <span title="Đã khôi phục" className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><CheckCircle2 size={15} /></span>}</article>)}{!logs.length && <p className="p-10 text-center text-sm text-slate-500">Chưa có thao tác nào được ghi nhận.</p>}</div>}
    {pagination.totalPages > 1 && <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm"><p className="text-slate-500">{pagination.total} bản ghi</p><div className="flex items-center gap-2"><button type="button" disabled={loading || pagination.page === 1} onClick={() => load(pagination.page - 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronLeft size={17} /></button><strong className="min-w-16 text-center">{pagination.page}/{pagination.totalPages}</strong><button type="button" disabled={loading || pagination.page === pagination.totalPages} onClick={() => load(pagination.page + 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronRight size={17} /></button></div></div>}
  </section>;
}
