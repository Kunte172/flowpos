import { Building2, Loader2, Save, X } from "lucide-react";
import { useEffect, useState } from "react";
import { apiFetch } from "../api/client";

export default function VietQrSettingsModal({ settings, onClose, onSave }) {
  const [form, setForm] = useState({ bankId: settings.bankId || "", bankName: settings.bankName || "", accountNo: settings.accountNo || "", accountName: settings.accountName || "", template: settings.template || "compact2" });
  const [banks, setBanks] = useState([]);
  const [loadingBanks, setLoadingBanks] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/api/payment-settings/banks")
      .then((data) => setBanks(data.banks || []))
      .catch(() => setError("Không tải được danh sách ngân hàng; bạn vẫn có thể nhập mã BIN thủ công."))
      .finally(() => setLoadingBanks(false));
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(form);
      onClose();
    } catch (requestError) {
      setError(requestError.message || "Không lưu được cấu hình VietQR.");
    } finally {
      setSaving(false);
    }
  };

  return <div className="fixed inset-0 z-60 grid place-items-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="Cấu hình VietQR">
    <form onSubmit={submit} className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
      <div className="flex items-start gap-3"><span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><Building2 size={21} /></span><div><h3 className="text-xl font-extrabold">Cấu hình VietQR</h3><p className="mt-1 text-sm text-slate-500">QR sẽ tự điền số tiền và mã hóa đơn khi thanh toán.</p></div><button type="button" onClick={onClose} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={20} /></button></div>
      {error && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">{error}</p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold text-slate-700 sm:col-span-2">Ngân hàng{loadingBanks ? <span className="ml-2 text-xs font-normal text-slate-400">Đang tải...</span> : banks.length ? <select required value={form.bankId} onChange={(event) => { const bank = banks.find((item) => item.bin === event.target.value); setForm((current) => ({ ...current, bankId: event.target.value, bankName: bank?.shortName || bank?.name || "" })); }} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal"><option value="">Chọn ngân hàng</option>{banks.map((bank) => <option key={bank.bin} value={bank.bin}>{bank.shortName} — {bank.name} ({bank.bin})</option>)}</select> : <input required minLength="2" maxLength="20" value={form.bankId} onChange={(event) => setForm((current) => ({ ...current, bankId: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" placeholder="Mã BIN, ví dụ 970422" />}</label>
        <label className="text-sm font-bold text-slate-700 sm:col-span-2">Tên ngân hàng trên hóa đơn<input required minLength="2" maxLength="160" value={form.bankName} onChange={(event) => setForm((current) => ({ ...current, bankName: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" placeholder="Ví dụ: MB Bank" /></label>
        <label className="text-sm font-bold text-slate-700">Số tài khoản<input required pattern="[A-Za-z0-9]+" maxLength="19" value={form.accountNo} onChange={(event) => setForm((current) => ({ ...current, accountNo: event.target.value.trim() }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label>
        <label className="text-sm font-bold text-slate-700">Tên chủ tài khoản<input required minLength="2" maxLength="100" value={form.accountName} onChange={(event) => setForm((current) => ({ ...current, accountName: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal uppercase" /></label>
        <label className="text-sm font-bold text-slate-700 sm:col-span-2">Mẫu QR<select value={form.template} onChange={(event) => setForm((current) => ({ ...current, template: event.target.value }))} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal"><option value="compact2">Đầy đủ thông tin (compact2)</option><option value="compact">QR và logo (compact)</option><option value="qr_only">Chỉ mã QR</option><option value="print">Mẫu in</option></select></label>
      </div>
      <div className="mt-6 flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Hủy</button><button disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />} Lưu VietQR</button></div>
    </form>
  </div>;
}
