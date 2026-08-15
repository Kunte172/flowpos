import { CheckCircle2, Printer, X } from "lucide-react";
import { money, shortDate } from "../utils/format";

function discountLabel(order) {
  if (!order.discountAmount) return "Không có";
  if (order.discountType === "PERCENT") return `${order.discountValue}%`;
  return money(order.discountValue);
}

export default function SaleSuccessModal({ order, storeName, onClose }) {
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

        <article className="invoice-print-root p-5 sm:p-8">
          <div className="flex justify-between gap-4">
            <div>
              <p className="text-xl font-black tracking-tight text-blue-700">FLOWPOS</p>
              <p className="mt-1 font-bold text-slate-800">{storeName}</p>
              <p className="mt-1 text-xs text-slate-500">HÓA ĐƠN BÁN HÀNG</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Mã hóa đơn</p>
              <p className="mt-1 font-extrabold text-slate-900">{order.id}</p>
              <p className="mt-1 text-xs text-slate-500">{shortDate(order.createdAt)}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
            <div><p className="text-xs text-slate-400">Khách hàng</p><p className="mt-1 font-bold">{order.customer}</p></div>
            <div><p className="text-xs text-slate-400">Thanh toán</p><p className="mt-1 font-bold">{order.payment}</p></div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-140 text-left text-sm">
              <thead className="border-y border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr><th className="px-3 py-3">Sản phẩm</th><th className="px-3 py-3 text-right">Đơn giá</th><th className="px-3 py-3 text-right">SL</th><th className="px-3 py-3 text-right">Thành tiền</th></tr>
              </thead>
              <tbody>{order.items?.map((item) => (
                <tr key={`${order.id}-${item.id}`} className="border-b border-slate-100">
                  <td className="px-3 py-3 font-semibold text-slate-800">{item.name}</td>
                  <td className="px-3 py-3 text-right text-slate-600">{money(item.price)}</td>
                  <td className="px-3 py-3 text-right font-bold">{item.quantity}</td>
                  <td className="px-3 py-3 text-right font-bold">{money(item.subtotal ?? item.price * item.quantity)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>

          <div className="ml-auto mt-6 max-w-sm space-y-3">
            <div className="flex justify-between text-sm text-slate-600"><span>Tạm tính</span><span>{money(order.subtotal ?? order.total)}</span></div>
            <div className="flex justify-between text-sm text-emerald-700"><span>Chiết khấu ({discountLabel(order)})</span><strong>-{money(order.discountAmount || 0)}</strong></div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-extrabold"><span>Tổng thanh toán</span><span className="text-blue-700">{money(order.total)}</span></div>
          </div>

          <p className="mt-10 border-t border-dashed border-slate-300 pt-5 text-center text-xs text-slate-500">Cảm ơn quý khách đã mua hàng!</p>
        </article>

        <footer className="print-hidden grid grid-cols-2 gap-3 border-t border-slate-100 p-5 sm:p-6">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-extrabold text-slate-600 hover:bg-slate-50">Bỏ qua</button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-extrabold text-white hover:bg-blue-700"><Printer size={18} /> In hóa đơn</button>
        </footer>
      </div>
    </div>
  );
}
