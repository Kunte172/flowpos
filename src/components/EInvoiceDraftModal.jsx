import { Download, FileBadge2, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { apiFetch } from "../api/client";

function downloadJson(value, code) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `flowpos-hddt-nhap-${code}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function EInvoiceDraftModal({ order, onClose, onSave }) {
  const [form, setForm] = useState({ buyerName: "", buyerTaxCode: "", buyerAddress: "", buyerEmail: "" });
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saved, setSaved] = useState(order?.eInvoice?.status === "DRAFT");
  const [error, setError] = useState("");

  useEffect(() => {
    setForm({
      buyerName: order?.eInvoice?.buyerName || order?.customer || "",
      buyerTaxCode: order?.eInvoice?.buyerTaxCode || "",
      buyerAddress: order?.eInvoice?.buyerAddress || "",
      buyerEmail: order?.eInvoice?.buyerEmail || "",
    });
    setSaved(order?.eInvoice?.status === "DRAFT");
  }, [order]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(order.id, form);
      setSaved(true);
    } catch (requestError) {
      setError(requestError.message || "Không lưu được bản nháp hóa đơn điện tử.");
    } finally {
      setSaving(false);
    }
  };

  const exportDraft = async () => {
    setExporting(true);
    setError("");
    try {
      const payload = await apiFetch(`/api/orders/${encodeURIComponent(order.id)}/e-invoice-payload`);
      downloadJson(payload, order.id);
    } catch (requestError) {
      setError(requestError.message || "Không xuất được tệp dữ liệu hóa đơn điện tử.");
    } finally {
      setExporting(false);
    }
  };

  return <div className="fixed inset-0 z-70 grid place-items-center bg-slate-950/55 p-4" role="dialog" aria-modal="true" aria-label="Dữ liệu hóa đơn điện tử">
    <form onSubmit={submit} className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
      <header className="flex items-start gap-3"><span className="grid size-11 place-items-center rounded-xl bg-violet-50 text-violet-700"><FileBadge2 size={22} /></span><div><h3 className="text-xl font-extrabold">Dữ liệu hóa đơn điện tử</h3><p className="mt-1 text-sm text-slate-500">Hóa đơn {order.id}</p></div><button type="button" onClick={onClose} className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={20} /></button></header>
      <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold leading-5 text-amber-800">Đây là bản nháp dữ liệu để lưu và chuyển sang nhà cung cấp HĐĐT. Tệp này chưa có mã cơ quan thuế và chưa phải hóa đơn điện tử hợp pháp.</p>
      {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-bold sm:col-span-2">Tên người mua/đơn vị<input required minLength={2} maxLength={160} value={form.buyerName} onChange={(event) => { setForm({ ...form, buyerName: event.target.value }); setSaved(false); }} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="text-sm font-bold">Mã số thuế <span className="font-normal text-slate-400">(nếu có)</span><input maxLength={30} value={form.buyerTaxCode} onChange={(event) => { setForm({ ...form, buyerTaxCode: event.target.value }); setSaved(false); }} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="text-sm font-bold">Email nhận hóa đơn<input type="email" value={form.buyerEmail} onChange={(event) => { setForm({ ...form, buyerEmail: event.target.value }); setSaved(false); }} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label><label className="text-sm font-bold sm:col-span-2">Địa chỉ<input maxLength={300} value={form.buyerAddress} onChange={(event) => { setForm({ ...form, buyerAddress: event.target.value }); setSaved(false); }} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" /></label></div>
      <footer className="mt-6 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2"><button disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-extrabold text-white disabled:opacity-50">{saving && <Loader2 size={17} className="animate-spin" />} Lưu bản nháp</button><button type="button" disabled={!saved || exporting} onClick={exportDraft} className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 px-4 py-3 text-sm font-extrabold text-violet-700 disabled:opacity-40">{exporting ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />} Xuất JSON tích hợp</button></footer>
    </form>
  </div>;
}
