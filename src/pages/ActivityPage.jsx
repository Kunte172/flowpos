import AuditLogPanel from "../components/AuditLogPanel";

export default function ActivityPage() {
  return <div className="min-w-0 space-y-5">
    <div>
      <h2 className="text-2xl font-extrabold text-slate-950">Nhật ký hoạt động</h2>
      <p className="mt-1 text-sm text-slate-500">Theo dõi thay đổi quan trọng và khôi phục sản phẩm hoặc khách hàng đã xóa.</p>
    </div>
    <AuditLogPanel />
  </div>;
}
