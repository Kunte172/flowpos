import { KeyRound, Landmark, Loader2, UserPlus, Users, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import VietQrSettingsModal from "../components/VietQrSettingsModal";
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
  const { paymentSettings, updatePaymentSettings } = useApp();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showVietQr, setShowVietQr] = useState(false);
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
      setShowCreate(false);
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
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">{can(PERMISSIONS.PAYMENT_SETTINGS_MANAGE) && <button type="button" onClick={() => setShowVietQr(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 py-2.5 text-xs font-extrabold text-blue-700"><Landmark size={16} /> Cấu hình VietQR</button>}<button type="button" onClick={() => { setError(""); setShowCreate(true); }} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-extrabold text-white"><UserPlus size={16} /> Tạo tài khoản</button></div>
      {(message || error) && <div role="status" className={`rounded-xl px-4 py-3 text-sm font-semibold ${error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{error || message}</div>}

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

      {showCreate && <div className="fixed inset-0 z-70 grid place-items-center bg-slate-950/50 p-3" role="dialog" aria-modal="true" aria-label="Tạo tài khoản nhân viên"><form onSubmit={createUser} className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl"><div className="flex items-center justify-between"><h2 className="text-lg font-extrabold text-slate-950">Tạo tài khoản</h2><button type="button" onClick={() => !saving && setShowCreate(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Đóng"><X size={20} /></button></div><div className="mt-4 grid gap-3"><input required minLength={2} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="h-11 rounded-xl border border-slate-200 px-3 text-sm" placeholder="Họ và tên" /><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-11 rounded-xl border border-slate-200 px-3 text-sm" placeholder="Email đăng nhập" /><input required type="password" minLength={8} maxLength={72} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="h-11 rounded-xl border border-slate-200 px-3 text-sm" placeholder="Mật khẩu tạm thời" /><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm">{assignableRoles.map((role) => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}</select></div>{error && <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</p>}<button disabled={saving} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white disabled:opacity-60">{saving ? <Loader2 className="animate-spin" size={18} /> : <UserPlus size={18} />} Tạo tài khoản</button></form></div>}
      {showVietQr && <VietQrSettingsModal settings={paymentSettings} onClose={() => setShowVietQr(false)} onSave={updatePaymentSettings} />}
    </div>
  );
}
