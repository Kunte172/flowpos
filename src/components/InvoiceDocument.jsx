import { money } from "../utils/format";
import { vietnameseMoneyWords } from "../utils/vietnameseNumber";
import { DEFAULT_PAYMENT_QR_PATH, DEFAULT_PAYMENT_QR_VIEWBOX_SIZE } from "../utils/defaultPaymentQr";

const legacyHeader = {
  address: "328 Tổ 13 Thạch Bàn, Long Biên, HN",
  phones: "0975.157.595 - 0986.410.062",
  services: [
    "Chuyên: Cung cấp vật tư",
    "điện nước, kim khí, đồ gia dụng",
    "Nhận thi công lắp đặt",
    "sửa chữa hệ thống điện nước",
  ],
  location: "Hà Nội",
};

const quantity = (value) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 3 }).format(Number(value) || 0);

function invoiceDate(value) {
  const date = new Date(value);
  return {
    day: date.getDate(),
    month: date.getMonth() + 1,
    year: date.getFullYear(),
    time: new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" }).format(date),
  };
}

export default function InvoiceDocument({
  order,
  sellerName,
  paymentSettings,
  showInvoiceQr = false,
  invoiceQrUrl = "",
  paperSize = "A5",
  printable = false,
}) {
  const bankName = paymentSettings?.bankName?.trim() || "BIDV";
  const date = invoiceDate(order.createdAt);
  const invoiceUnits = new Set((order.items || []).map((item) => item.unit || ""));
  const totalQuantity = invoiceUnits.size <= 1 ? order.items?.reduce((sum, item) => sum + Number(item.quantity || 0), 0) || 0 : null;

  const normalizedPaperSize = paperSize === "A4" ? "a4" : "a5";

  return <article className={`invoice-document invoice-a5-page invoice-paper-${normalizedPaperSize}${printable ? " invoice-print-root" : ""}`}>
    <header className="invoice-a5-header">
      <section className="invoice-a5-store">
        <h1>ĐẠI LÝ ĐĂNG HƯƠNG</h1>
        <p><strong>ĐC:</strong> {legacyHeader.address}</p>
        <p><strong>ĐT:</strong> {legacyHeader.phones}</p>
        {paymentSettings?.configured && <p className="invoice-a5-bank">{bankName} · {paymentSettings.accountName} · STK {paymentSettings.accountNo}</p>}
      </section>

      <section className="invoice-a5-general-qr" aria-label="QR thanh toán chung">
        <svg viewBox={`0 0 ${DEFAULT_PAYMENT_QR_VIEWBOX_SIZE} ${DEFAULT_PAYMENT_QR_VIEWBOX_SIZE}`} role="img" aria-label="QR thanh toán chung của cửa hàng" shapeRendering="crispEdges">
          <rect width={DEFAULT_PAYMENT_QR_VIEWBOX_SIZE} height={DEFAULT_PAYMENT_QR_VIEWBOX_SIZE} fill="#fff" />
          <path d={DEFAULT_PAYMENT_QR_PATH} fill="#000" />
        </svg>
      </section>

      <section className="invoice-a5-title">
        <h2>HÓA ĐƠN BÁN HÀNG</h2>
        {legacyHeader.services.map((line) => <p key={line}>{line}</p>)}
      </section>
    </header>

    <div className="invoice-a5-meta">
      <p><strong>Khách hàng:</strong> <span>{order.customer || "Khách lẻ"}</span></p>
      <p><strong>Mã HĐ:</strong> <span>{order.id}</span></p>
      <p><strong>Thanh toán:</strong> <span>{order.payment}</span></p>
      <p><strong>Thời gian:</strong> <span>{date.time} · {date.day}/{date.month}/{date.year}</span></p>
    </div>

    <table className="invoice-a5-table">
      <colgroup><col className="invoice-col-index" /><col className="invoice-col-name" /><col className="invoice-col-unit" /><col className="invoice-col-quantity" /><col className="invoice-col-price" /><col className="invoice-col-total" /></colgroup>
      <thead><tr><th>TT</th><th>Tên hàng</th><th>ĐVT</th><th>S.lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead>
      <tbody>{order.items?.map((item, index) => <tr key={`${order.id}-${item.id}-${index}`}>
        <td className="invoice-number">{index + 1}</td>
        <td>{item.name}{normalizedPaperSize === "a4" && item.discountAmount > 0 && <small className="invoice-line-discount">CK {item.discountType === "PERCENT" ? `${item.discountValue}%` : `${money(Math.round(item.discountAmount / Math.max(1, item.quantity)))}/đv`}</small>}</td>
        <td className="invoice-center">{item.unit || "—"}</td>
        <td className="invoice-number">{quantity(item.quantity)}</td>
        <td className="invoice-number">{money(item.price)}{normalizedPaperSize === "a5" && item.discountAmount > 0 && <small className="invoice-line-discount">CK {item.discountType === "PERCENT" ? `${item.discountValue}%` : `${money(Math.round(item.discountAmount / Math.max(1, item.quantity)))}/đv`}</small>}</td>
        <td className="invoice-number invoice-strong">{money(item.subtotal ?? item.price * item.quantity)}</td>
      </tr>)}</tbody>
      <tfoot>
        <tr><td colSpan="3" className="invoice-total-label">Tổng cộng</td><td className="invoice-number invoice-strong">{totalQuantity === null ? "—" : quantity(totalQuantity)}</td><td></td><td className="invoice-number invoice-grand-total">{money(order.total)}</td></tr>
      </tfoot>
    </table>

    <section className="invoice-a5-summary-group">
      {(order.itemDiscountAmount > 0 || order.discountAmount > 0) && <div className="invoice-a5-discount">
        <span>Tiền hàng: {money(order.grossSubtotal || order.subtotal + (order.itemDiscountAmount || 0))}</span>
        {order.itemDiscountAmount > 0 && <span>CK mặt hàng: -{money(order.itemDiscountAmount)}</span>}
        {order.discountAmount > 0 && <span>CK hóa đơn: -{money(order.discountAmount)}</span>}
      </div>}

      <p className="invoice-a5-words"><strong>Thành tiền (bằng chữ):</strong> {vietnameseMoneyWords(order.total)}.</p>
    </section>

    {showInvoiceQr && invoiceQrUrl && <section className="invoice-a5-order-qr">
      <img src={invoiceQrUrl} alt={`VietQR dành riêng cho hóa đơn ${order.id}`} />
      <div><strong>VietQR hóa đơn {order.id}</strong><p>Đã điền sẵn {money(order.total)} và nội dung chuyển khoản.</p></div>
    </section>}

    <footer className="invoice-a5-footer">
      <div><strong>Người mua ký</strong><span>(Ký, ghi rõ họ tên)</span></div>
      <div><p>{legacyHeader.location}, ngày {date.day} tháng {date.month} năm {date.year}</p><strong>Người bán hàng</strong><span>{sellerName || "(Ký, ghi rõ họ tên)"}</span></div>
    </footer>
  </article>;
}
