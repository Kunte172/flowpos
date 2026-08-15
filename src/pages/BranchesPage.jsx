import { Building2, MapPin, Package, Plus, TrendingUp, X } from "lucide-react";
import { useState } from "react";
import { useApp } from "../store/AppContext";
import { money } from "../utils/format";

export default function BranchesPage() {
  const { branches, createBranch } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    const data = new FormData(event.currentTarget);
    try {
      await createBranch({ name: data.get("name"), address: data.get("address") });
      setShowForm(false);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  return <div><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="text-2xl font-extrabold">Hệ thống chi nhánh</h2><p className="mt-1 text-sm text-slate-500">Dữ liệu chi nhánh được lưu và đồng bộ từ PostgreSQL</p></div><button onClick={() => setShowForm(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white"><Plus size={18} /> Thêm chi nhánh</button></div><div className="mt-6 grid gap-5 lg:grid-cols-3">{branches.map((branch) => <article key={branch.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"><div className="flex items-start justify-between"><span className="grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-700"><Building2 /></span><span className={`rounded-full px-2 py-1 text-xs font-bold ${branch.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{branch.isActive ? "Đang hoạt động" : "Tạm ngưng"}</span></div><h3 className="mt-4 font-extrabold">{branch.name}</h3><p className="mt-2 flex gap-2 text-sm text-slate-500"><MapPin size={16} className="shrink-0" />{branch.address}</p><div className="mt-5 space-y-3 border-t border-slate-100 pt-4"><div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm text-slate-500"><TrendingUp size={16} />Doanh thu</span><strong className="text-sm text-blue-700">{money(branch.revenue)}</strong></div><div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm text-slate-500"><Package size={16} />Tổng tồn</span><strong>{branch.stock.toLocaleString("vi-VN")}</strong></div></div></article>)}</div>

  {showForm && <div className="fixed inset-0 z-70 grid place-items-center bg-slate-950/50 p-4"><form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"><div className="flex items-center justify-between"><h3 className="text-xl font-extrabold">Thêm chi nhánh</h3><button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-2 hover:bg-slate-100"><X /></button></div>{error && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">{error}</p>}<label className="mt-5 block text-sm font-bold">Tên chi nhánh<input required minLength={2} name="name" className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="mt-4 block text-sm font-bold">Địa chỉ<input required minLength={3} name="address" className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label><button disabled={saving} className="mt-6 w-full rounded-xl bg-blue-600 py-3 font-extrabold text-white disabled:opacity-60">{saving ? "Đang lưu..." : "Lưu chi nhánh"}</button></form></div>}
  </div>;
}
