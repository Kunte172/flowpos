import { KeyRound, Loader2, ShieldCheck, UserPlus, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import LegacyDataMigration from "../components/LegacyDataMigration";
import AuditLogPanel from "../components/AuditLogPanel";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import { useApp } from "../store/AppContext";

const ROLE_LABELS = {
  OWNER: "Chủ cửa hàng",
  ADMIN: "Quản trị viên",
  MANAGER: "Quản lý",
  CASHIER: "Thu ngân",
  WAREHOUSE: "Nhân viên kho",
  ACCOUNTANT: "Kế toán",
};

const STAFF_ROLES = ["ADMIN", "MANAGER", "CASHIER", "WAREHOUSE", "ACCOUNTANT"];
const emptyForm = { fullName: "", email: "", password: "", role: "CASHIER" };

export default function TeamPage() {
  const { user: currentUser, can } = useAuth();
  const { refresh } = useApp();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const assignableRoles = currentUser.role === "OWNER" ? STAFF_ROLES : STAFF_ROLES.filter((role) => role !== "ADMIN");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch("/api/users");
      setUsers(data.users);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const createUser = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const data = await apiFetch("/api/users", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setUsers((current) => [...current, data.user]);
      setForm(emptyForm);
      setMessage(`Đã tạo tài khoản cho ${data.user.fullName}.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const updateUser = async (id, changes) => {
    setError("");
    setMessage("");
    try {
      const data = await apiFetch(`/api/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(changes),
      });
      setUsers((current) => current.map((user) => user.id === id ? data.user : user));
      setMessage("Đã cập nhật quyền người dùng.");
    } catch (requestError) {
      setError(requestError.message);
      await loadUsers();
    }
  };

  const resetPassword = async (user) => {
    const nextPassword = window.prompt(`Nhập mật khẩu mới cho ${user.fullName} (ít nhất 8 ký tự):`);
    if (!nextPassword) return;
    setError("");
    setMessage("");
    try {
      await apiFetch(`/api/users/${user.id}/password`, {
        method: "PATCH",
        body: JSON.stringify({ password: nextPassword }),
      });
      setMessage(`Đã đổi mật khẩu và đăng xuất mọi phiên của ${user.fullName}.`);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><ShieldCheck size={22} /></span>
          <div>
            <h2 className="text-xl font-extrabold text-slate-950">Nhân viên & phân quyền</h2>
            <p className="mt-1 text-sm text-slate-500">Chủ cửa hàng quản lý mọi tài khoản; Quản trị viên chỉ quản lý các vai trò thấp hơn.</p>
          </div>
        </div>

        {(message || error) && (
          <div role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
            {error || message}
          </div>
        )}

        <form onSubmit={createUser} className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <input required minLength={2} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder="Họ và tên" />
          <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder="Email đăng nhập" />
          <input required type="password" minLength={8} maxLength={72} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm" placeholder="Mật khẩu tạm thời" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
            {assignableRoles.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
          </select>
          <button disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-60">
            {saving ? <Loader2 className="animate-spin" size={18} /> : <UserPlus size={18} />} Tạo tài khoản
          </button>
        </form>
      </section>

      {currentUser.role === "OWNER" && <LegacyDataMigration currentStoreId={currentUser.storeId} onImported={refresh} />}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <Users size={19} className="text-blue-600" />
          <h3 className="font-extrabold text-slate-900">Danh sách người dùng</h3>
          <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">{users.length}</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500"><Loader2 className="animate-spin" size={18} /> Đang tải...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-5 py-3">Người dùng</th><th className="px-5 py-3">Vai trò</th><th className="px-5 py-3">Trạng thái</th><th className="px-5 py-3 text-right">Thao tác</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => {
                  const isOwner = user.role === "OWNER";
                  const isProtected = isOwner || (currentUser.role === "ADMIN" && user.role === "ADMIN");
                  return (
                    <tr key={user.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4"><p className="font-bold text-slate-900">{user.fullName}</p><p className="text-xs text-slate-500">{user.email}</p></td>
                      <td className="px-5 py-4">
                        {isProtected ? <span className="font-semibold text-blue-700">{ROLE_LABELS[user.role]}</span> : (
                          <select value={user.role} onChange={(e) => updateUser(user.id, { role: e.target.value })} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm">
                            {assignableRoles.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
                          </select>
                        )}
                      </td>
                      <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${user.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{user.isActive ? "Đang hoạt động" : "Đã khóa"}</span></td>
                      <td className="px-5 py-4">
                        {!isProtected && <div className="flex justify-end gap-2">
                          <button type="button" onClick={() => resetPassword(user)} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-blue-200 hover:text-blue-700" title="Đặt lại mật khẩu"><KeyRound size={17} /></button>
                          <button type="button" onClick={() => updateUser(user.id, { isActive: !user.isActive })} className={`rounded-lg px-3 py-2 text-xs font-bold ${user.isActive ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{user.isActive ? "Khóa" : "Mở khóa"}</button>
                        </div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {can(PERMISSIONS.AUDIT_VIEW) && <AuditLogPanel />}
    </div>
  );
}
