import { ChevronLeft, ChevronRight, History, Loader2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import { shortDate } from "../utils/format";

const ACTION_LABELS = {
  OWNER_REGISTER: "Tạo Chủ cửa hàng",
  PRODUCT_CREATE: "Tạo sản phẩm",
  PRODUCT_IMPORT: "Nhập sản phẩm Excel",
  PRODUCT_UPDATE: "Sửa sản phẩm",
  PRODUCT_DELETE: "Xóa sản phẩm",
  STOCK_RECEIVE: "Nhập kho",
  ORDER_CREATE: "Tạo đơn hàng",
  ORDER_STATUS_UPDATE: "Đổi trạng thái đơn",
  ORDER_DELETE: "Xóa hóa đơn",
  CUSTOMER_CREATE: "Tạo khách hàng",
  CUSTOMER_UPDATE: "Sửa khách hàng",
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
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  return <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4"><span className="grid size-10 place-items-center rounded-xl bg-violet-50 text-violet-700"><History size={20} /></span><div><h3 className="font-extrabold text-slate-900">Nhật ký thao tác</h3><p className="text-xs text-slate-500">Chỉ Chủ cửa hàng và Quản trị viên xem được</p></div><button type="button" onClick={() => load(pagination.page)} disabled={loading} className="ml-auto rounded-lg border border-slate-200 p-2 text-slate-500 disabled:opacity-50" title="Tải lại"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /></button></div>
    {error && <p className="m-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</p>}
    {loading && !logs.length ? <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500"><Loader2 size={18} className="animate-spin" /> Đang tải nhật ký...</div> : <div className="divide-y divide-slate-100">{logs.map((log) => <article key={log.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[180px_1fr_auto] sm:items-center"><div><p className="text-sm font-bold text-slate-800">{log.userName || "Hệ thống"}</p><p className="text-xs text-slate-400">{shortDate(log.createdAt)}</p></div><div><p className="text-sm font-extrabold text-violet-700">{ACTION_LABELS[log.action] || log.action}</p><p className="mt-0.5 text-xs text-slate-500">{detailsLabel(log.details) || `${log.entityType}${log.entityId ? ` · ${log.entityId}` : ""}`}</p></div><span className="w-fit rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-500">{log.entityType}</span></article>)}{!logs.length && <p className="p-10 text-center text-sm text-slate-500">Chưa có thao tác nào được ghi nhận.</p>}</div>}
    {pagination.totalPages > 1 && <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-sm"><p className="text-slate-500">{pagination.total} bản ghi</p><div className="flex items-center gap-2"><button type="button" disabled={loading || pagination.page === 1} onClick={() => load(pagination.page - 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronLeft size={17} /></button><strong className="min-w-16 text-center">{pagination.page}/{pagination.totalPages}</strong><button type="button" disabled={loading || pagination.page === pagination.totalPages} onClick={() => load(pagination.page + 1)} className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronRight size={17} /></button></div></div>}
  </section>;
}
