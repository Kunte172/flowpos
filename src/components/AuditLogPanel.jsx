import { CheckCircle2, ChevronLeft, ChevronRight, History, Loader2, RefreshCw, Undo2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import { useApp } from "../store/AppContext";
import { shortDate } from "../utils/format";

const ACTION_LABELS = {
  OWNER_REGISTER: "Tạo Chủ cửa hàng",
  PRODUCT_CREATE: "Tạo sản phẩm",
  PRODUCT_IMPORT: "Nhập sản phẩm Excel",
  PRODUCT_UPDATE: "Sửa sản phẩm",
  PRODUCT_DELETE: "Xóa sản phẩm",
  PRODUCT_RESTORE: "Hoàn tác xóa sản phẩm",
  STOCK_RECEIVE: "Nhập kho",
  ORDER_CREATE: "Tạo đơn hàng",
  ORDER_STATUS_UPDATE: "Đổi trạng thái đơn",
  ORDER_DELETE: "Xóa hóa đơn",
  CUSTOMER_CREATE: "Tạo khách hàng",
  CUSTOMER_UPDATE: "Sửa khách hàng",
  CUSTOMER_DELETE: "Xóa khách hàng",
  CUSTOMER_RESTORE: "Hoàn tác xóa khách hàng",
  VIETQR_UPDATE: "Sửa cấu hình VietQR",
  USER_CREATE: "Tạo người dùng",
  USER_UPDATE: "Sửa quyền người dùng",
  USER_PASSWORD_RESET: "Đặt lại mật khẩu",
  BACKUP_EXPORT: "Xuất bản sao lưu",
  LEGACY_IMPORT: "Nhập dữ liệu cũ",
};

function detailsLabel(details) {
  if (!details || typeof details !== "object") return "";
  const values = [details.name, details.code, details.sku, details.customer, details.fullName]
    .filter(Boolean);
  if (details.total) values.push(`${details.total} mục`);
  if (details.status) values.push(details.status);
  return values.slice(0, 3).join(" · ");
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

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch(`/api/audit-logs?page=${page}&pageSize=20`);
      setLogs(data.logs);
      setPagination(data.pagination);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(1); }, [load]);

  const undo = async (log) => {
    const target = detailsLabel(log.details) || log.entityType;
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

  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-700"><History size={20} /></span><div className="min-w-0"><h3 className="font-extrabold text-slate-900">Nhật ký thao tác</h3><p className="text-xs text-slate-500">Owner, Admin và Quản lý có thể xem; thao tác xóa hợp lệ có thể hoàn tác</p></div><button type="button" onClick={() => load(pagination.page)} disabled={loading} className="ml-auto shrink-0 rounded-lg border border-slate-200 p-2 text-slate-500 disabled:opacity-50" title="Tải lại"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /></button></div>
    {message && <p role="status" className="m-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-700">{message}</p>}
    {error && <p className="m-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</p>}
    {loading && !logs.length ? <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500"><Loader2 size={18} className="animate-spin" /> Đang tải nhật ký...</div> : <div className="divide-y divide-slate-100">{logs.map((log) => <article key={log.id} className="grid min-w-0 gap-3 px-5 py-4 sm:grid-cols-[180px_minmax(0,1fr)_auto] sm:items-center"><div><p className="text-sm font-bold text-slate-800">{log.userName || "Hệ thống"}</p><p className="text-xs text-slate-400">{shortDate(log.createdAt)}</p></div><div className="min-w-0"><p className="text-sm font-extrabold text-violet-700">{ACTION_LABELS[log.action] || log.action}</p><p className="mt-0.5 truncate text-xs text-slate-500">{detailsLabel(log.details) || `${log.entityType}${log.entityId ? ` · ${log.entityId}` : ""}`}</p></div><div className="flex flex-wrap items-center gap-2 sm:justify-end"><span className="w-fit rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">{log.entityType}</span>{log.undoStatus === "AVAILABLE" && can(PERMISSIONS.AUDIT_UNDO) && <button type="button" disabled={undoingId === log.id} onClick={() => undo(log)} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1.5 text-xs font-extrabold text-amber-800 hover:bg-amber-200 disabled:opacity-50">{undoingId === log.id ? <Loader2 size={14} className="animate-spin" /> : <Undo2 size={14} />} Hoàn tác</button>}{log.undoStatus === "RESTORED" && <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700"><CheckCircle2 size={13} /> Đã khôi phục</span>}</div></article>)}{!logs.length && <p className="p-10 text-center text-sm text-slate-500">Chưa có thao tác nào được ghi nhận.</p>}</div>}
    {pagination.totalPages > 1 && <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm"><p className="text-slate-500">{pagination.total} bản ghi</p><div className="flex items-center gap-2"><button type="button" disabled={loading || pagination.page === 1} onClick={() => load(pagination.page - 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronLeft size={17} /></button><strong className="min-w-16 text-center">{pagination.page}/{pagination.totalPages}</strong><button type="button" disabled={loading || pagination.page === pagination.totalPages} onClick={() => load(pagination.page + 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronRight size={17} /></button></div></div>}
  </section>;
}
