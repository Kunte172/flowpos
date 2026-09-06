const PAGE_WIDTH = 1748;
const PAGE_HEIGHT = 2480;
const MARGIN = 72;
const CONTENT_WIDTH = PAGE_WIDTH - (MARGIN * 2);
const FONT = "Arial, sans-serif";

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

function setFont(context, size, weight = 700) {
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
    const width = context.measureText(line).width;
    if (options.align === "center") drawX = x + ((maxWidth - width) / 2);
    if (options.align === "right") drawX = x + maxWidth - width;
    context.fillText(line, drawX, y + (index * lineHeight));
  });
  return limited.length * lineHeight;
}

function drawRule(context, y) {
  context.strokeStyle = "#111827";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(MARGIN, y);
  context.lineTo(PAGE_WIDTH - MARGIN, y);
  context.stroke();
}

function drawHeader(context, invoice, generalQr) {
  const store = invoice.querySelector(".invoice-a5-store");
  const title = invoice.querySelector(".invoice-a5-title");
  const storeWidth = 600;
  const qrSize = 320;
  const qrX = MARGIN + storeWidth + 12;
  const titleX = qrX + qrSize + 32;
  const titleWidth = PAGE_WIDTH - MARGIN - titleX;
  setFont(context, 48, 900);
  drawWrapped(context, textOf(store, "h1"), MARGIN, 62, storeWidth - 20, 52, { maxLines: 2 });
  setFont(context, 27, 800);
  texts(store, "p").forEach((line, index) => drawWrapped(context, line, MARGIN, 160 + (index * 40), storeWidth - 20, 34, { maxLines: 1 }));
  if (generalQr) context.drawImage(generalQr, qrX, 46, qrSize, qrSize);
  else {
    context.strokeStyle = "#111827";
    context.lineWidth = 3;
    context.strokeRect(qrX, 46, qrSize, qrSize);
    setFont(context, 27, 800);
    drawWrapped(context, "QR không tải được", qrX + 16, 180, qrSize - 32, 34, { align: "center" });
  }
  setFont(context, 44, 900);
  drawWrapped(context, textOf(title, "h2"), titleX, 68, titleWidth, 50, { align: "center", maxLines: 2 });
  setFont(context, 24, 800);
  texts(title, "p").forEach((line, index) => drawWrapped(context, line, titleX, 160 + (index * 36), titleWidth, 31, { align: "center", maxLines: 1 }));
  drawRule(context, 396);
  return 426;
}

function drawMeta(context, invoice, y) {
  const values = texts(invoice, ".invoice-a5-meta p");
  setFont(context, 33, 800);
  const width = (CONTENT_WIDTH - 34) / 2;
  values.forEach((value, index) => drawWrapped(context, value, MARGIN + ((index % 2) * (width + 34)), y + (Math.floor(index / 2) * 50), width, 39, { maxLines: 1 }));
  return y + 118;
}

const COLS = [72, 620, 138, 170, 270, 334];
const HEADERS = ["TT", "TÊN HÀNG", "ĐVT", "S.LƯỢNG", "ĐƠN GIÁ", "THÀNH TIỀN"];

function drawCell(context, text, x, y, width, height, options = {}) {
  context.strokeStyle = "#111827";
  context.lineWidth = 3.5;
  context.strokeRect(x, y, width, height);
  setFont(context, options.size || 31, options.weight || 800);
  const lines = wrapLines(context, text, width - 24);
  const lineHeight = options.lineHeight || 38;
  const top = y + Math.max(12, (height - (lines.length * lineHeight)) / 2);
  lines.forEach((line, index) => {
    const measured = context.measureText(line).width;
    let drawX = x + 12;
    if (options.align === "center") drawX = x + ((width - measured) / 2);
    if (options.align === "right") drawX = x + width - 12 - measured;
    context.fillText(line, drawX, top + (index * lineHeight));
  });
}

function drawTableHeader(context, y) {
  context.fillStyle = "#d1d5db";
  context.fillRect(MARGIN, y, CONTENT_WIDTH, 68);
  let x = MARGIN;
  HEADERS.forEach((header, index) => { drawCell(context, header, x, y, COLS[index], 68, { size: 28, weight: 900, align: "center", lineHeight: 34 }); x += COLS[index]; });
  return y + 68;
}

function parseInvoice(invoice) {
  return {
    rows: [...invoice.querySelectorAll(".invoice-a5-table tbody tr")].map((row) => texts(row, "td")),
    total: texts(invoice, ".invoice-a5-table tfoot td"),
    discounts: texts(invoice, ".invoice-a5-discount span"),
    words: textOf(invoice, ".invoice-a5-words"),
    buyer: texts(invoice.querySelector(".invoice-a5-footer div:first-child"), "strong, span"),
    seller: texts(invoice.querySelector(".invoice-a5-footer div:last-child"), "p, strong, span"),
  };
}

function rowHeight(context, cells) {
  setFont(context, 31, 800);
  return Math.max(74, (wrapLines(context, cells[1] || "", COLS[1] - 24).length * 38) + 24);
}

function drawDataRow(context, cells, y, height) {
  let x = MARGIN;
  cells.forEach((cell, index) => {
    drawCell(context, cell, x, y, COLS[index], height, { align: index === 1 ? "left" : (index >= 3 ? "right" : "center"), weight: index === 5 ? 900 : 700 });
    x += COLS[index];
  });
  return y + height;
}

function drawTotalRow(context, total, y) {
  const normalized = total.length === 4 ? [total[0], "", "", total[1], total[2], total[3]] : total;
  context.fillStyle = "#d1d5db";
  context.fillRect(MARGIN, y, CONTENT_WIDTH, 74);
  let x = MARGIN;
  normalized.forEach((cell, index) => { drawCell(context, cell, x, y, COLS[index], 74, { align: index === 0 ? "center" : "right", weight: 900 }); x += COLS[index]; });
  return y + 74;
}

function drawClosing(context, parsed, invoice, orderQr, startY) {
  let y = startY;
  if (parsed.discounts.length) {
    setFont(context, 30, 800);
    parsed.discounts.forEach((line) => { drawWrapped(context, line, MARGIN, y, CONTENT_WIDTH, 38); y += 44; });
  }
  y += 12;
  setFont(context, 31, 800);
  y += drawWrapped(context, parsed.words, MARGIN, y, CONTENT_WIDTH, 40) + 20;
  drawRule(context, y);
  y += 28;
  if (orderQr) {
    const size = 260;
    context.drawImage(orderQr, MARGIN, y, size, size);
    setFont(context, 30, 800);
    drawWrapped(context, textOf(invoice, ".invoice-a5-order-qr div"), MARGIN + size + 28, y + 60, CONTENT_WIDTH - size - 28, 38);
    y += size + 30;
  }
  const half = CONTENT_WIDTH / 2;
  setFont(context, 29, 800);
  parsed.buyer.forEach((line, index) => drawWrapped(context, line, MARGIN, y + (index * 40), half, 36, { align: "center" }));
  parsed.seller.forEach((line, index) => drawWrapped(context, line, MARGIN + half, y + (index * 40), half, 36, { align: "center" }));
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

export async function createA4CarrierPdf(printPortal, orderId) {
  const invoice = printPortal?.querySelector(".invoice-document");
  if (!invoice) throw new Error("Không tìm thấy nội dung hóa đơn để xuất A5.");
  const [generalQr, orderQr] = await Promise.all([
    loadSafeImage(invoice.querySelector(".invoice-a5-general-qr img")?.src),
    loadSafeImage(invoice.querySelector(".invoice-a5-order-qr img")?.src),
  ]);
  const parsed = parseInvoice(invoice);
  const pages = [makePage()];
  let page = pages[0];
  let y = drawMeta(page.context, invoice, drawHeader(page.context, invoice, generalQr));
  y = drawTableHeader(page.context, y);
  parsed.rows.forEach((cells) => {
    const height = rowHeight(page.context, cells);
    if (y + height > PAGE_HEIGHT - 120) { page = makePage(); pages.push(page); y = drawTableHeader(page.context, MARGIN); }
    y = drawDataRow(page.context, cells, y, height);
  });
  const closingHeight = 470 + (parsed.discounts.length * 44) + (orderQr ? 300 : 0);
  if (y + 64 + closingHeight > PAGE_HEIGHT - MARGIN) { page = makePage(); pages.push(page); y = drawTableHeader(page.context, MARGIN); }
  y = drawTotalRow(page.context, parsed.total, y) + 24;
  drawClosing(page.context, parsed, invoice, orderQr, y);
  const safeOrderId = String(orderId || "hoa-don").replace(/[^a-z0-9_-]+/gi, "-");
  const jpegs = await Promise.all(pages.map((item) => makeA4CarrierJpeg(item.canvas)));
  return new File([buildA4Pdf(jpegs)], `hoa-don-${safeOrderId}-A5-tren-A4.pdf`, { type: "application/pdf" });
}

export async function shareA5Invoice(printPortal, orderId) {
  const files = [await createA4CarrierPdf(printPortal, orderId)];
  const shareData = { files, title: `Hóa đơn ${orderId}: A5 trên trang A4`, text: "Mở bằng Canon PRINT, chọn Output Size A4 và nạp giấy A5 căn giữa khay." };
  if (navigator.share && navigator.canShare?.({ files })) { await navigator.share(shareData); return "shared"; }
  downloadFiles(files);
  return "downloaded";
}
