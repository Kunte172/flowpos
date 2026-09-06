const PAGE_WIDTH = 1748;
const PAGE_HEIGHT = 2480;
const SIDE_MARGIN = 59;
const TOP_MARGIN = 83;
const CONTENT_WIDTH = PAGE_WIDTH - (SIDE_MARGIN * 2);
const FONT = "Arial, Helvetica, sans-serif";

function textOf(root, selector) {
  return root?.querySelector(selector)?.textContent?.replace(/\s+/g, " ").trim() || "";
}

function texts(root, selector) {
  return [...(root?.querySelectorAll(selector) || [])].map((node) => node.textContent?.replace(/\s+/g, " ").trim() || "");
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function loadSafeImage(url) {
  if (!url) return null;
  try {
    const response = await fetch(url, { mode: "cors", credentials: "omit", cache: "no-store" });
    if (!response.ok) return null;
    const dataUrl = await blobToDataUrl(await response.blob());
    return await new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = dataUrl;
    });
  } catch {
    return null;
  }
}

function makePage() {
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_WIDTH;
  canvas.height = PAGE_HEIGHT;
  const context = canvas.getContext("2d", { alpha: false });
  context.fillStyle = "#fff";
  context.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  context.textBaseline = "top";
  context.fillStyle = "#111827";
  return { canvas, context };
}

function setFont(context, size, weight = 900) {
  context.font = `${weight} ${size}px ${FONT}`;
  context.fillStyle = "#111827";
}

function wrapLines(context, text, maxWidth) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let line = words[0];
  for (let index = 1; index < words.length; index += 1) {
    const candidate = `${line} ${words[index]}`;
    if (context.measureText(candidate).width <= maxWidth) line = candidate;
    else { lines.push(line); line = words[index]; }
  }
  lines.push(line);
  return lines;
}

function drawWrapped(context, text, x, y, maxWidth, lineHeight, options = {}) {
  const lines = wrapLines(context, text, maxWidth);
  const limited = options.maxLines ? lines.slice(0, options.maxLines) : lines;
  limited.forEach((line, index) => {
    let drawX = x;
    const measuredWidth = context.measureText(line).width;
    const width = Math.min(measuredWidth, maxWidth);
    if (options.align === "center") drawX = x + ((maxWidth - width) / 2);
    if (options.align === "right") drawX = x + maxWidth - width;
    context.fillText(line, drawX, y + (index * lineHeight), maxWidth);
  });
  return limited.length * lineHeight;
}

function drawRule(context, y) {
  context.strokeStyle = "#111827";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(SIDE_MARGIN, y);
  context.lineTo(PAGE_WIDTH - SIDE_MARGIN, y);
  context.stroke();
}

function drawHeader(context, invoice, generalQr) {
  const store = invoice.querySelector(".invoice-a5-store");
  const title = invoice.querySelector(".invoice-a5-title");
  const storeWidth = 610;
  const qrSize = 320;
  const qrX = SIDE_MARGIN + storeWidth + 12;
  const titleX = qrX + qrSize + 32;
  const titleWidth = PAGE_WIDTH - SIDE_MARGIN - titleX;
  setFont(context, 72, 900);
  drawWrapped(context, textOf(store, "h1"), SIDE_MARGIN, TOP_MARGIN, storeWidth - 20, 76, { maxLines: 2 });
  setFont(context, 42, 900);
  texts(store, "p").forEach((line, index) => drawWrapped(context, line, SIDE_MARGIN, TOP_MARGIN + 167 + (index * 55), storeWidth - 20, 48, { maxLines: 1 }));
  if (generalQr) context.drawImage(generalQr, qrX, TOP_MARGIN, qrSize, qrSize);
  else {
    context.strokeStyle = "#111827";
    context.lineWidth = 3;
    context.strokeRect(qrX, TOP_MARGIN, qrSize, qrSize);
    setFont(context, 40, 900);
    drawWrapped(context, "QR không tải được", qrX + 16, TOP_MARGIN + 134, qrSize - 32, 46, { align: "center" });
  }
  setFont(context, 70, 900);
  drawWrapped(context, textOf(title, "h2"), titleX, TOP_MARGIN + 4, titleWidth, 74, { align: "center", maxLines: 2 });
  setFont(context, 38, 900);
  texts(title, "p").forEach((line, index) => drawWrapped(context, line, titleX, TOP_MARGIN + 162 + (index * 46), titleWidth, 42, { align: "center", maxLines: 1 }));
  drawRule(context, TOP_MARGIN + 354);
  return TOP_MARGIN + 386;
}

function drawMeta(context, invoice, y) {
  const values = texts(invoice, ".invoice-a5-meta p");
  setFont(context, 48, 900);
  const width = (CONTENT_WIDTH - 34) / 2;
  values.forEach((value, index) => drawWrapped(context, value, SIDE_MARGIN + ((index % 2) * (width + 34)), y + (Math.floor(index / 2) * 64), width, 56, { maxLines: 1 }));
  return y + 148;
}

const COLS = [70, 646, 140, 175, 270, 329];
const HEADERS = ["TT", "TÊN HÀNG", "ĐVT", "S.LƯỢNG", "ĐƠN GIÁ", "THÀNH TIỀN"];

function drawCell(context, text, x, y, width, height, options = {}) {
  context.strokeStyle = "#111827";
  context.lineWidth = 3.5;
  context.strokeRect(x, y, width, height);
  setFont(context, options.size || 48, options.weight || 900);
  const lines = wrapLines(context, text, width - 24);
  const lineHeight = options.lineHeight || 54;
  const top = y + Math.max(12, (height - (lines.length * lineHeight)) / 2);
  lines.forEach((line, index) => {
    const measured = Math.min(context.measureText(line).width, width - 24);
    let drawX = x + 12;
    if (options.align === "center") drawX = x + ((width - measured) / 2);
    if (options.align === "right") drawX = x + width - 12 - measured;
    context.fillText(line, drawX, top + (index * lineHeight), width - 24);
  });
}

function drawTableHeader(context, y) {
  context.fillStyle = "#d1d5db";
  context.fillRect(SIDE_MARGIN, y, CONTENT_WIDTH, 94);
  let x = SIDE_MARGIN;
  HEADERS.forEach((header, index) => { drawCell(context, header, x, y, COLS[index], 94, { size: 40, weight: 900, align: "center", lineHeight: 44 }); x += COLS[index]; });
  return y + 94;
}

function parseInvoice(invoice) {
  return {
    rows: [...invoice.querySelectorAll(".invoice-a5-table tbody tr")].map((row) => {
      const discount = textOf(row, ".invoice-line-discount");
      const cells = texts(row, "td");
      if (discount && cells[4]?.endsWith(discount)) cells[4] = cells[4].slice(0, -discount.length).trim();
      return { cells, discount };
    }),
    total: texts(invoice, ".invoice-a5-table tfoot td"),
    discounts: texts(invoice, ".invoice-a5-discount span"),
    words: textOf(invoice, ".invoice-a5-words"),
    buyer: texts(invoice.querySelector(".invoice-a5-footer div:first-child"), "strong, span"),
    seller: texts(invoice.querySelector(".invoice-a5-footer div:last-child"), "p, strong, span"),
  };
}

function rowHeight(context, row) {
  setFont(context, 48, 900);
  return Math.max(row.discount ? 128 : 108, (wrapLines(context, row.cells[1] || "", COLS[1] - 24).length * 54) + 28);
}

function drawPriceCell(context, price, discount, x, y, width, height) {
  context.strokeStyle = "#111827";
  context.lineWidth = 3.5;
  context.strokeRect(x, y, width, height);
  setFont(context, 48, 900);
  const priceWidth = Math.min(context.measureText(price).width, width - 24);
  const priceY = discount ? y + 18 : y + Math.max(12, (height - 54) / 2);
  context.fillText(price, x + width - 12 - priceWidth, priceY, width - 24);
  if (discount) {
    setFont(context, 30, 900);
    const discountWidth = Math.min(context.measureText(discount).width, width - 24);
    context.fillStyle = "#064e3b";
    context.fillText(discount, x + width - 12 - discountWidth, priceY + 60, width - 24);
  }
}

function drawDataRow(context, row, y, height) {
  let x = SIDE_MARGIN;
  row.cells.forEach((cell, index) => {
    if (index === 4) drawPriceCell(context, cell, row.discount, x, y, COLS[index], height);
    else drawCell(context, cell, x, y, COLS[index], height, { align: index === 1 ? "left" : (index >= 3 ? "right" : "center"), weight: 900, lineHeight: 54 });
    x += COLS[index];
  });
  return y + height;
}

function drawTotalRow(context, total, y) {
  const normalized = total.length === 4 ? total : [total.slice(0, 3).join(" "), ...total.slice(3)];
  const widths = [COLS[0] + COLS[1] + COLS[2], COLS[3], COLS[4], COLS[5]];
  context.fillStyle = "#d1d5db";
  context.fillRect(SIDE_MARGIN, y, CONTENT_WIDTH, 96);
  let x = SIDE_MARGIN;
  normalized.forEach((cell, index) => { drawCell(context, cell, x, y, widths[index], 96, { size: 48, align: index === 0 ? "center" : "right", weight: 900 }); x += widths[index]; });
  return y + 96;
}

function drawClosing(context, parsed, invoice, orderQr, startY) {
  let y = startY;
  if (parsed.discounts.length) {
    setFont(context, 40, 900);
    parsed.discounts.forEach((line) => { drawWrapped(context, line, SIDE_MARGIN, y, CONTENT_WIDTH, 48); y += 54; });
  }
  y += 12;
  setFont(context, 44, 900);
  y += drawWrapped(context, parsed.words, SIDE_MARGIN, y, CONTENT_WIDTH, 52) + 24;
  drawRule(context, y);
  y += 28;
  if (orderQr) {
    const size = 260;
    context.drawImage(orderQr, SIDE_MARGIN, y, size, size);
    setFont(context, 40, 900);
    drawWrapped(context, textOf(invoice, ".invoice-a5-order-qr div"), SIDE_MARGIN + size + 28, y + 60, CONTENT_WIDTH - size - 28, 48);
    y += size + 30;
  }
  const half = CONTENT_WIDTH / 2;
  setFont(context, 42, 900);
  parsed.buyer.forEach((line, index) => drawWrapped(context, line, SIDE_MARGIN, y + (index * 50), half, 46, { align: "center" }));
  parsed.seller.forEach((line, index) => drawWrapped(context, line, SIDE_MARGIN + half, y + (index * 50), half, 46, { align: "center" }));
}

function canvasToBlob(canvas, type = "image/png", quality) {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Không tạo được tệp hóa đơn.")), type, quality));
}

function downloadFiles(files) {
  files.forEach((file, index) => window.setTimeout(() => {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2_000);
  }, index * 300));
}

function asciiBytes(value) {
  return new TextEncoder().encode(value);
}

function joinBytes(parts) {
  const length = parts.reduce((total, part) => total + part.length, 0);
  const result = new Uint8Array(length);
  let offset = 0;
  parts.forEach((part) => { result.set(part, offset); offset += part.length; });
  return result;
}

async function makeA4CarrierJpeg(a5Canvas) {
  const a4 = document.createElement("canvas");
  a4.width = 2480;
  a4.height = 3508;
  const context = a4.getContext("2d", { alpha: false });
  context.fillStyle = "#fff";
  context.fillRect(0, 0, a4.width, a4.height);
  const a5Left = Math.round((a4.width - PAGE_WIDTH) / 2);
  context.drawImage(a5Canvas, a5Left, 0, PAGE_WIDTH, PAGE_HEIGHT);
  return new Uint8Array(await (await canvasToBlob(a4, "image/jpeg", 1)).arrayBuffer());
}

async function makeA4FullPageJpeg(a5Canvas) {
  const a4 = document.createElement("canvas");
  a4.width = 2480;
  a4.height = 3508;
  const context = a4.getContext("2d", { alpha: false });
  context.fillStyle = "#fff";
  context.fillRect(0, 0, a4.width, a4.height);
  context.drawImage(a5Canvas, 0, 0, a4.width, a4.height);
  return new Uint8Array(await (await canvasToBlob(a4, "image/jpeg", 1)).arrayBuffer());
}

function buildA4Pdf(jpegs) {
  const objectCount = 2 + (jpegs.length * 3);
  const objects = new Array(objectCount + 1);
  objects[1] = asciiBytes("<< /Type /Catalog /Pages 2 0 R >>");
  const pageIds = jpegs.map((_, index) => 3 + (index * 3));
  objects[2] = asciiBytes(`<< /Type /Pages /Count ${jpegs.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`);
  jpegs.forEach((jpeg, index) => {
    const pageId = pageIds[index];
    const contentId = pageId + 1;
    const imageId = pageId + 2;
    const commands = "q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n";
    objects[pageId] = asciiBytes(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    objects[contentId] = asciiBytes(`<< /Length ${commands.length} >>\nstream\n${commands}endstream`);
    objects[imageId] = joinBytes([
      asciiBytes(`<< /Type /XObject /Subtype /Image /Width 2480 /Height 3508 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`),
      jpeg,
      asciiBytes("\nendstream"),
    ]);
  });

  const parts = [new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10])];
  const offsets = new Array(objectCount + 1).fill(0);
  let byteLength = parts[0].length;
  for (let id = 1; id <= objectCount; id += 1) {
    offsets[id] = byteLength;
    const object = joinBytes([asciiBytes(`${id} 0 obj\n`), objects[id], asciiBytes("\nendobj\n")]);
    parts.push(object);
    byteLength += object.length;
  }
  const xrefOffset = byteLength;
  const xref = [`xref\n0 ${objectCount + 1}\n`, "0000000000 65535 f \n"];
  for (let id = 1; id <= objectCount; id += 1) xref.push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  xref.push(`trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
  parts.push(asciiBytes(xref.join("")));
  return new Blob(parts, { type: "application/pdf" });
}

export async function createInvoicePdf(printPortal, orderId, paperSize = "A5") {
  const invoice = printPortal?.querySelector(".invoice-document");
  if (!invoice) throw new Error(`Không tìm thấy nội dung hóa đơn để xuất ${paperSize}.`);
  const [generalQr, orderQr] = await Promise.all([
    loadSafeImage(invoice.querySelector(".invoice-a5-general-qr img")?.src),
    loadSafeImage(invoice.querySelector(".invoice-a5-order-qr img")?.src),
  ]);
  const parsed = parseInvoice(invoice);
  const pages = [makePage()];
  let page = pages[0];
  let y = drawMeta(page.context, invoice, drawHeader(page.context, invoice, generalQr));
  y = drawTableHeader(page.context, y);
  parsed.rows.forEach((row) => {
    const height = rowHeight(page.context, row);
    if (y + height > PAGE_HEIGHT - 140) { page = makePage(); pages.push(page); y = drawTableHeader(page.context, TOP_MARGIN); }
    y = drawDataRow(page.context, row, y, height);
  });
  const closingHeight = 560 + (parsed.discounts.length * 54) + (orderQr ? 320 : 0);
  if (y + 96 + closingHeight > PAGE_HEIGHT - SIDE_MARGIN) { page = makePage(); pages.push(page); y = drawTableHeader(page.context, TOP_MARGIN); }
  y = drawTotalRow(page.context, parsed.total, y) + 24;
  drawClosing(page.context, parsed, invoice, orderQr, y);
  const safeOrderId = String(orderId || "hoa-don").replace(/[^a-z0-9_-]+/gi, "-");
  const isA4 = paperSize === "A4";
  const jpegs = await Promise.all(pages.map((item) => isA4 ? makeA4FullPageJpeg(item.canvas) : makeA4CarrierJpeg(item.canvas)));
  const suffix = isA4 ? "A4" : "A5-tren-A4";
  return new File([buildA4Pdf(jpegs)], `hoa-don-${safeOrderId}-${suffix}.pdf`, { type: "application/pdf" });
}

export const createA4CarrierPdf = (printPortal, orderId) => createInvoicePdf(printPortal, orderId, "A5");

export async function shareInvoice(printPortal, orderId, paperSize = "A5") {
  const files = [await createInvoicePdf(printPortal, orderId, paperSize)];
  const isA4 = paperSize === "A4";
  const shareData = {
    files,
    title: `Hóa đơn ${orderId}: ${isA4 ? "A4" : "A5 trên trang A4"}`,
    text: isA4
      ? "Mở bằng Canon PRINT, chọn Output Size A4 và nạp giấy A4."
      : "Mở bằng Canon PRINT, chọn Output Size A4 và nạp giấy A5 căn giữa khay.",
  };
  if (navigator.share && navigator.canShare?.({ files })) { await navigator.share(shareData); return "shared"; }
  downloadFiles(files);
  return "downloaded";
}

export const shareA5Invoice = (printPortal, orderId) => shareInvoice(printPortal, orderId, "A5");
