import { CheckCircle2, EyeOff, Printer, QrCode, X } from "lucide-react";
import { useState } from "react";
import { buildVietQrUrl } from "../utils/vietqr";
import InvoiceDocument from "./InvoiceDocument";
import InvoicePrintDialog from "./InvoicePrintDialog";

export default function SaleSuccessModal({ order, storeName, sellerName, paymentSettings, onClose }) {
  const [showInvoiceQr, setShowInvoiceQr] = useState(false);
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const invoiceQrUrl = buildVietQrUrl(paymentSettings, order.total, order.id);

  return (
    <div className="fixed inset-0 z-70 grid place-items-center bg-slate-950/55 p-4" role="dialog" aria-modal="true" aria-label="Bán hàng thành công">
      <div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <header className="print-hidden flex items-start gap-3 border-b border-slate-100 p-5 sm:p-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={27} /></span>
          <div>
            <h2 className="text-xl font-extrabold text-slate-950">Bán hàng thành công</h2>
            <p className="mt-1 text-sm text-slate-500">Đã tạo {order.id} và tự động trừ kho.</p>
          </div>
          <button type="button" aria-label="Đóng" onClick={onClose} className="ml-auto rounded-xl p-2 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
        </header>

        <div className="invoice-a5-preview"><InvoiceDocument order={order} storeName={storeName} sellerName={sellerName} paymentSettings={paymentSettings} showInvoiceQr={showInvoiceQr} invoiceQrUrl={invoiceQrUrl} /></div>

        <footer className="print-hidden grid grid-cols-2 gap-3 border-t border-slate-100 p-5 sm:grid-cols-3 sm:p-6">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-extrabold text-slate-600 hover:bg-slate-50">Bỏ qua</button>
          {invoiceQrUrl && <button type="button" onClick={() => setShowInvoiceQr((value) => !value)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 px-3 py-3 text-sm font-extrabold text-blue-700">{showInvoiceQr ? <EyeOff size={18} /> : <QrCode size={18} />} {showInvoiceQr ? "Ẩn QR HĐ" : "Hiện QR HĐ"}</button>}
          <button type="button" onClick={() => setShowPrintDialog(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white hover:bg-blue-700"><Printer size={18} /> In hóa đơn</button>
        </footer>
      </div>
      <InvoicePrintDialog open={showPrintDialog} order={order} storeName={storeName} sellerName={sellerName} paymentSettings={paymentSettings} showInvoiceQr={showInvoiceQr} invoiceQrUrl={invoiceQrUrl} onClose={() => setShowPrintDialog(false)} />
    </div>
  );
}
