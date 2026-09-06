import { Check, FileText, Printer, X } from "lucide-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import InvoiceDocument from "./InvoiceDocument";
import { shareInvoice } from "../utils/invoiceCanvas";

const formats = [
  { id: "A4", title: "Hóa đơn A4", description: "Chữ và bảng lớn, phù hợp lưu hồ sơ hoặc hóa đơn nhiều mặt hàng." },
  { id: "A5", title: "Hóa đơn A5", description: "Bố cục nhỏ gọn theo mẫu hóa đơn cửa hàng hiện tại." },
];

function waitForElementLoad(element) {
  if (element.tagName === "IMG" && element.complete) return Promise.resolve();
  if (element.tagName === "LINK" && element.sheet) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => resolve();
    element.addEventListener("load", finish, { once: true });
    element.addEventListener("error", finish, { once: true });
    window.setTimeout(finish, 8_000);
  });
}

async function waitForPrintDocument(frame) {
  const printDocument = frame.contentDocument;
  await Promise.all([...printDocument.querySelectorAll('link[rel="stylesheet"], img')].map(waitForElementLoad));
  await printDocument.fonts?.ready;
  await new Promise((resolve) => frame.contentWindow.requestAnimationFrame(() => frame.contentWindow.requestAnimationFrame(resolve)));
}

export default function InvoicePrintDialog({
  open,
  order,
  storeName,
  sellerName,
  paymentSettings,
  showInvoiceQr,
  invoiceQrUrl,
  onClose,
}) {
  const [paperSize, setPaperSize] = useState("A5");
  const [printing, setPrinting] = useState(false);
  const [printMessage, setPrintMessage] = useState("");
  const printFrameRef = useRef(null);

  if (!open || !order) return null;

  const printInvoice = async () => {
    if (printing) return;
    setPrinting(true);
    setPrintMessage("");
    const source = document.getElementById("flowpos-print-portal");
    if (!source) {
      setPrinting(false);
      return;
    }

    if (/Android/i.test(window.navigator.userAgent)) {
      try {
        const result = await shareInvoice(source, order.id, paperSize);
        if (result === "downloaded") {
          setPrintMessage(paperSize === "A4"
            ? "Đã tải PDF A4. Mở Canon PRINT → chọn PDF → Output Size A4 → nạp giấy A4."
            : "Đã tải PDF A4 có nội dung A5. Mở Canon PRINT → chọn PDF → Output Size A4 → nạp giấy A5 căn giữa khay.");
          setPrinting(false);
        } else {
          setPrinting(false);
          onClose();
        }
      } catch (error) {
        setPrinting(false);
        if (error?.name !== "AbortError") setPrintMessage(error.message || `Không tạo được hóa đơn ${paperSize} để gửi sang Canon PRINT.`);
      }
      return;
    }

    printFrameRef.current?.remove();
    const frame = document.createElement("iframe");
    frame.title = "Tài liệu in hóa đơn FlowPOS";
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;left:-10000px;top:0;width:794px;height:1123px;border:0;background:white;";
    document.body.appendChild(frame);
    printFrameRef.current = frame;

    const printDocument = frame.contentDocument;
    printDocument.open();
    printDocument.write(`<!doctype html><html lang="vi"><head><meta charset="UTF-8"><base href="${window.location.origin}/"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>`);
    printDocument.close();

    document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => printDocument.head.appendChild(node.cloneNode(true)));
    const printRoot = source.cloneNode(true);
    printRoot.removeAttribute("aria-hidden");
    printDocument.body.appendChild(printRoot);

    const driverPaper = paperSize;
    const margin = driverPaper === "A4" ? "7mm 7mm 12mm 4mm" : "8mm";
    const invoiceWidth = paperSize === "A4" ? "199mm" : "132mm";
    const override = printDocument.createElement("style");
    override.textContent = `
      @page { size: ${driverPaper} portrait; margin: ${margin}; }
      html, body { margin: 0 !important; background: #fff !important; }
      body > #flowpos-print-portal { display: block !important; }
      .invoice-print-root { page: auto !important; width: ${invoiceWidth} !important; max-width: ${invoiceWidth} !important; margin: 0 auto !important; padding: 0 !important; }
    `;
    printDocument.head.appendChild(override);

    try {
      await waitForPrintDocument(frame);
      const finish = () => {
        setPrinting(false);
        onClose();
        window.setTimeout(() => {
          frame.remove();
          if (printFrameRef.current === frame) printFrameRef.current = null;
        }, 1_500);
      };
      frame.contentWindow.addEventListener("afterprint", finish, { once: true });
      frame.contentWindow.focus();
      frame.contentWindow.print();
      window.setTimeout(() => setPrinting(false), 15_000);
    } catch {
      frame.remove();
      printFrameRef.current = null;
      setPrinting(false);
    }
  };

  const printPortal = createPortal(
    <div id="flowpos-print-portal" className="invoice-print-portal" aria-hidden="true">
      <InvoiceDocument
        order={order}
        storeName={storeName}
        sellerName={sellerName}
        paymentSettings={paymentSettings}
        showInvoiceQr={showInvoiceQr}
        invoiceQrUrl={invoiceQrUrl}
        paperSize={paperSize}
        printable
      />
    </div>,
    document.body,
  );

  return <>
    <div className="fixed inset-0 z-90 grid place-items-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-label="Chọn mẫu in hóa đơn">
      <div className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
        <header className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><FileText size={21} /></span>
          <div><h2 className="text-lg font-extrabold text-slate-950">Chọn mẫu in hóa đơn</h2><p className="mt-1 text-sm text-slate-500">FlowPOS sẽ căn đúng bố cục theo khổ giấy đã chọn.</p></div>
          <button type="button" aria-label="Đóng" onClick={onClose} className="ml-auto rounded-xl p-2 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
        </header>

        <div className="mt-5 grid grid-cols-2 gap-3" role="tablist" aria-label="Khổ giấy hóa đơn">
          {formats.map((format) => <button key={format.id} type="button" role="tab" aria-selected={paperSize === format.id} onClick={() => setPaperSize(format.id)} className={`relative rounded-2xl border p-4 text-left transition ${paperSize === format.id ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100" : "border-slate-200 hover:bg-slate-50"}`}>
            {paperSize === format.id && <span className="absolute right-3 top-3 grid size-5 place-items-center rounded-full bg-blue-600 text-white"><Check size={13} strokeWidth={3} /></span>}
            <strong className="block pr-6 text-base text-slate-900">{format.title}</strong>
            <span className="mt-2 block text-xs leading-5 text-slate-500">{format.description}</span>
          </button>)}
        </div>

        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold leading-5 text-amber-800">{/Android/i.test(window.navigator.userAgent)
          ? (paperSize === "A4"
            ? "FlowPOS sẽ gửi PDF A4 nguyên định dạng sang bảng Chia sẻ. Chọn Canon PRINT → Output Size A4 → nạp giấy A4."
            : "FlowPOS sẽ tạo PDF khổ A4 nhưng căn nội dung vào vùng A5 ở nửa trên. Trong Canon PRINT chọn Output Size A4, bật Minimize Margins and Print và nạp giấy A5 căn giữa khay.")
          : `Trong hộp thoại máy in, chọn khổ ${paperSize}, tỷ lệ 100% và lề mặc định.`}</p>
        {printMessage && <p role="status" className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-bold leading-5 text-blue-800">{printMessage}</p>}

        <div className="mt-5 flex justify-end gap-3 border-t border-slate-100 pt-4">
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600">Hủy</button>
          <button type="button" disabled={printing} onClick={printInvoice} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-extrabold text-white disabled:opacity-60"><Printer size={17} /> {printing ? "Đang mở bản in..." : "In hóa đơn"}</button>
        </div>
      </div>
    </div>
    {printPortal}
  </>;
}
