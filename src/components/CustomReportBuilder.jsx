import { Download, FileSpreadsheet, Filter, Loader2 } from "lucide-react";
import { useState } from "react";
import { apiFetch } from "../api/client";
import { money, shortDate } from "../utils/format";

const STATUS_OPTIONS = [["COMPLETED", "Đã hoàn thành"], ["RETURNED", "Đã trả hàng"], ["ALL", "Tất cả trạng thái"]];
const PAYMENT_OPTIONS = [["ALL", "Tất cả thanh toán"], ["QR ngân hàng", "QR ngân hàng"], ["Tiền mặt", "Tiền mặt"], ["Chuyển khoản", "Chuyển khoản (dữ liệu cũ)"]];

function dateInput(daysAgo = 0) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

async function exportReport(report) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();
  const summaryRows = [
    ["BÁO CÁO FLOWPOS TÙY CHỌN"],
    ["Tạo lúc", new Date(report.generatedAt).toLocaleString("vi-VN")],
    ["Từ ngày", report.filters.from],
    ["Đến ngày", report.filters.to],
    ["Số ngày", report.filters.days],
    ["Trạng thái", report.filters.status],
    ["Thanh toán", report.filters.payment],
    ["Khách hàng", report.filters.customer || "Tất cả"],
    [],
    ["Số đơn", report.summary.orders],
    ["Hóa đơn hoàn thành", report.summary.completedOrders],
    ["Hóa đơn trả hàng", report.summary.returnedOrders],
    ["Giá trị trả hàng", report.summary.returnedAmount],
    ["Doanh thu", report.summary.revenue],
    ["Giá trị trung bình", report.summary.average],
    ...(report.summary.profit !== undefined ? [["Giá vốn", report.summary.cost], ["Lợi nhuận", report.summary.profit]] : []),
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet["!cols"] = [{ wch: 24 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(workbook, summarySheet, "Tổng hợp");

  const orders = report.orders.map((order) => ({
    "Mã hóa đơn": order.code,
    "Ngày": new Date(order.createdAt).toLocaleString("vi-VN"),
    "Khách hàng": order.customer,
    "Thanh toán": order.payment,
    "Trạng thái": order.status,
    "Tiền hàng": order.grossSubtotal,
    "CK mặt hàng": order.itemDiscountAmount,
    "CK hóa đơn": order.discountAmount,
    "Tổng tiền": order.total,
  }));
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(orders), "Hóa đơn");

  const lines = report.orders.flatMap((order) => order.items.map((item) => ({
    "Mã hóa đơn": order.code,
    "Sản phẩm": item.name,
    "Số lượng": item.quantity,
    "Đơn vị": item.unit || "",
    "Đơn giá": item.price,
    "Tiền hàng": item.grossSubtotal,
    "Loại chiết khấu": item.discountType,
    "Giá trị chiết khấu": item.discountValue,
    "Tiền chiết khấu": item.discountAmount,
    "Thành tiền": item.subtotal,
  })));
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(lines), "Chi tiết hàng");
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(report.topProducts.map((item) => ({ "Sản phẩm": item.name, "Số lượng": item.quantity, "Doanh thu dòng hàng": item.revenue }))), "Bán chạy");
  XLSX.writeFile(workbook, `flowpos-bao-cao-${report.filters.from}-${report.filters.to}.xlsx`);
}

export default function CustomReportBuilder() {
  const [filters, setFilters] = useState({ from: dateInput(29), to: dateInput(), status: "COMPLETED", payment: "ALL", customer: "" });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const generate = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams(filters);
      const data = await apiFetch(`/api/reports/custom?${query.toString()}`);
      setReport(data.report);
    } catch (requestError) {
      setError(requestError.message || "Không tạo được báo cáo.");
    } finally {
      setLoading(false);
    }
  };

  const download = async () => {
    setExporting(true);
    try { await exportReport(report); } finally { setExporting(false); }
  };

  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-start gap-3"><span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><FileSpreadsheet size={21} /></span><div><h2 className="font-extrabold text-slate-950">Tạo báo cáo theo khoảng ngày</h2><p className="mt-1 text-sm text-slate-500">Chọn ngày bắt đầu và kết thúc, tối đa 366 ngày.</p></div></div>
    <form onSubmit={generate} className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-6"><label className="text-xs font-bold text-slate-500">Từ ngày<input required type="date" value={filters.from} max={filters.to} onChange={(event) => setFilters({ ...filters, from: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-800" /></label><label className="text-xs font-bold text-slate-500">Đến ngày<input required type="date" value={filters.to} min={filters.from} max={dateInput()} onChange={(event) => setFilters({ ...filters, to: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-800" /></label><label className="text-xs font-bold text-slate-500">Trạng thái<select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800">{STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="text-xs font-bold text-slate-500">Thanh toán<select value={filters.payment} onChange={(event) => setFilters({ ...filters, payment: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800">{PAYMENT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="text-xs font-bold text-slate-500">Khách hàng<input maxLength={160} value={filters.customer} onChange={(event) => setFilters({ ...filters, customer: event.target.value })} className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-800" placeholder="Để trống = tất cả" /></label><button disabled={loading} className="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-extrabold text-white disabled:opacity-50">{loading ? <Loader2 size={17} className="animate-spin" /> : <Filter size={17} />} Tạo báo cáo</button></form>
    {error && <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</p>}
    {report && <div className="mt-6"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-slate-500">Có {report.summary.orders.toLocaleString("vi-VN")} hóa đơn từ {report.filters.from} đến {report.filters.to}{report.truncated ? " (đã giới hạn 10.000 dòng)" : ""}.</p><button type="button" disabled={exporting} onClick={download} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-extrabold text-white disabled:opacity-50">{exporting ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />} Xuất Excel</button></div><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-400">Số hóa đơn</p><p className="mt-1 text-xl font-black">{report.summary.orders.toLocaleString("vi-VN")}</p></div><div className="rounded-xl bg-blue-50 p-4"><p className="text-xs text-blue-600">Doanh thu hoàn thành</p><p className="mt-1 text-xl font-black text-blue-800">{money(report.summary.revenue)}</p></div><div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-emerald-600">Trung bình/đơn hoàn thành</p><p className="mt-1 text-xl font-black text-emerald-800">{money(report.summary.average)}</p></div>{report.summary.returnedOrders > 0 && <div className="rounded-xl bg-amber-50 p-4"><p className="text-xs text-amber-700">Giá trị trả hàng</p><p className="mt-1 text-xl font-black text-amber-900">{money(report.summary.returnedAmount)}</p></div>}{report.summary.profit !== undefined && <div className="rounded-xl bg-violet-50 p-4"><p className="text-xs text-violet-600">Lợi nhuận</p><p className="mt-1 text-xl font-black text-violet-800">{money(report.summary.profit)}</p></div>}</div><div className="mt-5 overflow-x-auto"><table className="w-full min-w-180 text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Hóa đơn</th><th className="px-3 py-3">Ngày</th><th className="px-3 py-3">Khách hàng</th><th className="px-3 py-3">Thanh toán</th><th className="px-3 py-3">Trạng thái</th><th className="px-3 py-3 text-right">Tổng</th></tr></thead><tbody>{report.orders.slice(0, 50).map((order) => <tr key={order.code} className="border-t border-slate-100"><td className="px-3 py-3 font-bold">{order.code}</td><td className="px-3 py-3 text-slate-500">{shortDate(order.createdAt)}</td><td className="px-3 py-3">{order.customer}</td><td className="px-3 py-3">{order.payment}</td><td className="px-3 py-3">{order.status}</td><td className="px-3 py-3 text-right font-bold">{money(order.total)}</td></tr>)}</tbody></table></div>{report.orders.length > 50 && <p className="mt-3 text-xs text-slate-400">Bảng xem trước 50 hóa đơn; file Excel chứa toàn bộ dữ liệu.</p>}</div>}
  </section>;
}
