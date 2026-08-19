import { Pencil, Phone, Search, Trash2, Undo2, UserPlus, Users, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { PERMISSIONS } from "../auth/permissions";
import { useApp } from "../store/AppContext";
import { money } from "../utils/format";

export default function CustomersPage() {
  const { customers, createCustomer, updateCustomer, deleteCustomer, restoreCustomer } = useApp();
  const { can } = useAuth();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [formMode, setFormMode] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [undoCustomer, setUndoCustomer] = useState(null);

  const filtered = useMemo(() => customers.filter((item) =>
    `${item.name} ${item.phone || ""}`.toLowerCase().includes(query.toLowerCase())), [customers, query]);
  const selected = customers.find((item) => item.id === selectedId) || null;
  const editing = formMode === "edit" ? selected : null;

  const openCreate = () => { setError(""); setFormMode("create"); };
  const openEdit = () => { setError(""); setFormMode("edit"); };
  const closeForm = () => { if (!saving) setFormMode(null); };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const input = {
      name: data.get("name"),
      phone: data.get("phone"),
      group: data.get("group"),
    };
    try {
      if (editing) await updateCustomer(editing.id, input);
      else {
        const customer = await createCustomer(input);
        setSelectedId(customer.id);
      }
      setFormMode(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const removeCustomer = async () => {
    if (!selected || !window.confirm(`Xóa khách hàng ${selected.name}?\n\nHóa đơn cũ vẫn được giữ nguyên.`)) return;
    setError("");
    setMessage("");
    try {
      await deleteCustomer(selected.id);
      setUndoCustomer(selected);
      setSelectedId(null);
      setMessage(`Đã xóa ${selected.name}.`);
    } catch (requestError) {
      setError(requestError.message || "Không xóa được khách hàng.");
    }
  };

  const undoDelete = async () => {
    if (!undoCustomer) return;
    setError("");
    try {
      const restored = await restoreCustomer(undoCustomer.id);
      setSelectedId(restored.id);
      setUndoCustomer(null);
      setMessage(`Đã hoàn tác, khôi phục ${restored.name}.`);
    } catch (requestError) {
      setError(requestError.message || "Không hoàn tác được thao tác xóa.");
    }
  };

  return <div>
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="text-2xl font-extrabold">Khách hàng</h2><p className="mt-1 text-sm text-slate-500">Chọn một khách để xem chi tiết và chỉnh sửa thông tin</p></div>{can(PERMISSIONS.CUSTOMERS_UPDATE) && <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white"><UserPlus size={17} /> Thêm khách hàng</button>}</div>
    {(error || message) && <div role="status" className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}><span>{error || message}</span>{undoCustomer && !error && <button type="button" onClick={undoDelete} className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 font-bold text-emerald-700 shadow-sm"><Undo2 size={16} /> Hoàn tác</button>}</div>}
    <label className="relative mt-5 block max-w-md"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm" placeholder="Tên hoặc số điện thoại..." /></label>

    {selected && <section className="mt-5 flex flex-col gap-4 rounded-2xl border border-blue-200 bg-blue-50 p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-wide text-blue-600">Khách đang chọn</p><h3 className="mt-1 text-lg font-extrabold text-slate-900">{selected.name}</h3><p className="mt-1 text-sm text-slate-600">{selected.phone || "Chưa có số điện thoại"} · {selected.group}</p></div>{can(PERMISSIONS.CUSTOMERS_UPDATE) && <div className="flex flex-wrap gap-2"><button onClick={openEdit} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-blue-700 shadow-sm ring-1 ring-blue-200"><Pencil size={16} /> Chỉnh sửa</button><button onClick={removeCustomer} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-rose-700 shadow-sm ring-1 ring-rose-200"><Trash2 size={16} /> Xóa</button></div>}</section>}

    <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.map((customer) => <button type="button" key={customer.id} onClick={() => setSelectedId(customer.id)} className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${selectedId === customer.id ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200"}`}><div className="flex items-start justify-between"><span className="grid size-12 place-items-center rounded-2xl bg-violet-50 text-violet-700"><Users /></span><span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700">{customer.group}</span></div><h3 className="mt-4 font-extrabold">{customer.name}</h3><p className="mt-1 flex items-center gap-2 text-sm text-slate-500"><Phone size={14} /> {customer.phone || "Chưa có số điện thoại"}</p><div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4"><div><p className="text-xs text-slate-400">Tổng chi tiêu</p><p className="mt-1 text-sm font-extrabold text-blue-700">{money(customer.spent)}</p></div><div><p className="text-xs text-slate-400">Số đơn</p><p className="mt-1 text-sm font-extrabold">{customer.orders}</p></div></div></button>)}</div>

    {formMode && <div className="fixed inset-0 z-70 grid place-items-center bg-slate-950/50 p-4"><form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><h3 className="text-xl font-extrabold">{editing ? "Chỉnh sửa khách hàng" : "Thêm khách hàng"}</h3><button type="button" onClick={closeForm} className="rounded-lg p-2 hover:bg-slate-100"><X /></button></div>{error && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</p>}<label className="mt-5 block text-sm font-bold">Tên khách hàng<input required minLength={2} name="name" defaultValue={editing?.name || ""} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="mt-4 block text-sm font-bold">Số điện thoại<input name="phone" defaultValue={editing?.phone || ""} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" placeholder="Dùng để nhận diện khách khi bán hàng" /></label><label className="mt-4 block text-sm font-bold">Nhóm khách<select name="group" defaultValue={editing?.group || "Khách lẻ"} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal"><option>Khách lẻ</option><option>Khách VIP</option><option>Đại lý</option></select></label><button disabled={saving} className="mt-6 w-full rounded-xl bg-blue-600 py-3 font-extrabold text-white disabled:opacity-60">{saving ? "Đang lưu..." : editing ? "Lưu thay đổi" : "Lưu khách hàng"}</button></form></div>}
  </div>;
}
