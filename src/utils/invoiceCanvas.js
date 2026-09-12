const PAGE_WIDTH = 1748;
const PAGE_HEIGHT = 2480;
const FONT = "Arial, Helvetica, sans-serif";

const PRINT_PROFILES = {
  A4: {
    side: 72, left: 5, right: 30, top: 4, cols: [77, 662, 147, 182, 288, 357],
    storeWidth: 650, storeTitleSize: 54, storeTitleY: 14, storeTitleLine: 58,
    storeTextSize: 30, storeTextY: 122, storeTextGap: 40, storeTextLine: 35,
    qrSize: 160, qrY: 4, invoiceTitleSize: 52, invoiceTitleY: 18, invoiceTitleLine: 56,
    serviceSize: 27, serviceY: 122, serviceGap: 36, serviceLine: 32,
    headerRuleY: 354, headerEndY: 384,
    metaSize: 26, metaGap: 44, metaLine: 31, metaHeight: 105,
    tableHeaderSize: 30, tableHeaderHeight: 68, tableHeaderLine: 34,
    bodySize: 33, numericSize: 33, bodyLine: 40, rowMin: 78, discountRowMin: 78,
    totalLabelSize: 34, totalNumericSize: 34, totalHeight: 74,
    summarySize: 30, summaryLine: 38, summaryGap: 44,
    wordsSize: 39, wordsLine: 48, wordsAfter: 20, footerSize: 36, footerGap: 48, footerLine: 44,
    bottomGuard: 120,
  },
  A5: {
    side: 0, left: 0, right: 0, top: 24, cols: [75, 692, 150, 188, 290, 353],
    storeWidth: 670, storeTitleSize: 58, storeTitleY: 28, storeTitleLine: 64,
    storeTextSize: 30, storeTextY: 132, storeTextGap: 40, storeTextLine: 34,
    qrSize: 240, qrY: 24, invoiceTitleSize: 60, invoiceTitleY: 32, invoiceTitleLine: 66,
    serviceSize: 34, serviceY: 140, serviceGap: 42, serviceLine: 38,
    headerRuleY: 346, headerEndY: 376,
    metaSize: 24, metaGap: 40, metaLine: 29, metaHeight: 100,
    tableHeaderSize: 38, tableHeaderHeight: 60, tableHeaderLine: 44,
    bodySize: 48, numericSize: 41, bodyLine: 54, rowMin: 60, discountRowMin: 84,
    totalLabelSize: 48, totalNumericSize: 41, totalHeight: 60,
    summarySize: 40, summaryLine: 48, summaryGap: 54,
    wordsSize: 44, wordsLine: 52, wordsAfter: 24, footerSize: 42, footerGap: 50, footerLine: 46,
    bottomGuard: 80,
  },
};

const pageLeft = (profile) => profile.left ?? profile.side;
const pageRight = (profile) => profile.right ?? profile.side;
const contentWidth = (profile) => PAGE_WIDTH - pageLeft(profile) - pageRight(profile);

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

function drawRule(context, y, profile) {
  context.strokeStyle = "#111827";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(pageLeft(profile), y);
  context.lineTo(PAGE_WIDTH - pageRight(profile), y);
  context.stroke();
}

function drawHeader(context, invoice, generalQr, profile) {
  const store = invoice.querySelector(".invoice-a5-store");
  const title = invoice.querySelector(".invoice-a5-title");
  const storeWidth = profile.storeWidth;
  const qrSize = profile.qrSize;
  const left = pageLeft(profile);
  const qrX = left + storeWidth + 12;
  const titleX = qrX + qrSize + 32;
  const titleWidth = PAGE_WIDTH - pageRight(profile) - titleX;
  setFont(context, profile.storeTitleSize, 900);
  drawWrapped(context, textOf(store, "h1"), left, profile.storeTitleY, storeWidth - 20, profile.storeTitleLine, { maxLines: 2 });
  setFont(context, profile.storeTextSize, 900);
  const storeLines = texts(store, "p");
  storeLines.forEach((line, index) => drawWrapped(context, line, left, profile.storeTextY + (index * profile.storeTextGap), storeWidth - 20, profile.storeTextLine, { maxLines: index === storeLines.length - 1 ? 2 : 1 }));
  if (generalQr) {
    context.save();
    context.imageSmoothingEnabled = false;
    context.drawImage(generalQr, qrX, profile.qrY, qrSize, qrSize);
    context.restore();
  }
  else {
    context.strokeStyle = "#111827";
    context.lineWidth = 3;
    context.strokeRect(qrX, profile.qrY, qrSize, qrSize);
    setFont(context, profile.serviceSize, 900);
    drawWrapped(context, "QR không tải được", qrX + 16, profile.qrY + ((qrSize - profile.serviceLine) / 2), qrSize - 32, profile.serviceLine, { align: "center" });
  }
  setFont(context, profile.invoiceTitleSize, 900);
  drawWrapped(context, textOf(title, "h2"), titleX, profile.invoiceTitleY, titleWidth, profile.invoiceTitleLine, { align: "center", maxLines: 2 });
  setFont(context, profile.serviceSize, 900);
  texts(title, "p").forEach((line, index) => drawWrapped(context, line, titleX, profile.serviceY + (index * profile.serviceGap), titleWidth, profile.serviceLine, { align: "center", maxLines: 1 }));
  drawRule(context, profile.headerRuleY, profile);
  return profile.headerEndY;
}

function drawMeta(context, invoice, y, profile) {
  const values = texts(invoice, ".invoice-a5-meta p");
  setFont(context, profile.metaSize, 900);
  const width = (contentWidth(profile) - 34) / 2;
  values.forEach((value, index) => drawWrapped(context, value, pageLeft(profile) + ((index % 2) * (width + 34)), y + (Math.floor(index / 2) * profile.metaGap), width, profile.metaLine, { maxLines: 1 }));
  return y + profile.metaHeight;
}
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

function drawTableHeader(context, y, profile) {
  context.fillStyle = "#d1d5db";
  context.fillRect(pageLeft(profile), y, contentWidth(profile), profile.tableHeaderHeight);
  let x = pageLeft(profile);
  HEADERS.forEach((header, index) => {
    drawCell(context, header, x, y, profile.cols[index], profile.tableHeaderHeight, { size: profile.tableHeaderSize, weight: 900, align: "center", lineHeight: profile.tableHeaderLine });
    x += profile.cols[index];
  });
  return y + profile.tableHeaderHeight;
}

function parseInvoice(invoice) {
  return {
    rows: [...invoice.querySelectorAll(".invoice-a5-table tbody tr")].map((row) => {
      const discount = textOf(row, ".invoice-line-discount");
      const cells = texts(row, "td");
      if (discount) [1, 4].forEach((index) => {
        if (cells[index]?.endsWith(discount)) cells[index] = cells[index].slice(0, -discount.length).trim();
      });
      return { cells, discount };
    }),
    total: texts(invoice, ".invoice-a5-table tfoot td"),
    discounts: texts(invoice, ".invoice-a5-discount span"),
    words: textOf(invoice, ".invoice-a5-words"),
    buyer: texts(invoice.querySelector(".invoice-a5-footer div:first-child"), "strong, span"),
    seller: texts(invoice.querySelector(".invoice-a5-footer div:last-child"), "p, strong, span"),
  };
}

function rowHeight(context, row, profile) {
  setFont(context, profile.bodySize, 900);
  const name = profile === PRINT_PROFILES.A4 && row.discount ? `${row.cells[1]} ${row.discount}` : row.cells[1];
  return Math.max(row.discount ? profile.discountRowMin : profile.rowMin, (wrapLines(context, name || "", profile.cols[1] - 24).length * profile.bodyLine) + 28);
}

function drawPriceCell(context, price, discount, x, y, width, height, profile) {
  context.strokeStyle = "#111827";
  context.lineWidth = 3.5;
  context.strokeRect(x, y, width, height);
  setFont(context, profile.numericSize, 900);
  const priceWidth = Math.min(context.measureText(price).width, width - 24);
  const compactA5 = profile === PRINT_PROFILES.A5;
  const priceY = discount ? y + (compactA5 ? 6 : 18) : y + Math.max(6, (height - profile.bodyLine) / 2);
  context.fillText(price, x + width - 12 - priceWidth, priceY, width - 24);
  if (discount) {
    setFont(context, compactA5 ? 26 : 30, 900);
    const discountWidth = Math.min(context.measureText(discount).width, width - 24);
    context.fillStyle = "#064e3b";
    context.fillText(discount, x + width - 12 - discountWidth, priceY + (compactA5 ? 46 : 60), width - 24);
  }
}

function drawDataRow(context, row, y, height, profile) {
  let x = pageLeft(profile);
  row.cells.forEach((cell, index) => {
    const discountInPrice = profile === PRINT_PROFILES.A5;
    if (index === 4) drawPriceCell(context, cell, discountInPrice ? row.discount : "", x, y, profile.cols[index], height, profile);
    else {
      const displayed = index === 1 && !discountInPrice && row.discount ? `${cell} ${row.discount}` : cell;
      const size = index >= 3 ? profile.numericSize : profile.bodySize;
      drawCell(context, displayed, x, y, profile.cols[index], height, { size, align: index === 1 ? "left" : (index >= 3 ? "right" : "center"), weight: 900, lineHeight: profile.bodyLine });
    }
    x += profile.cols[index];
  });
  return y + height;
}

function drawTotalRow(context, total, y, profile) {
  const normalized = total.length === 4 ? total : [total.slice(0, 3).join(" "), ...total.slice(3)];
  const widths = [profile.cols[0] + profile.cols[1] + profile.cols[2], profile.cols[3], profile.cols[4], profile.cols[5]];
  context.fillStyle = "#d1d5db";
  context.fillRect(pageLeft(profile), y, contentWidth(profile), profile.totalHeight);
  let x = pageLeft(profile);
  normalized.forEach((cell, index) => {
    drawCell(context, cell, x, y, widths[index], profile.totalHeight, { size: index === 0 ? profile.totalLabelSize : profile.totalNumericSize, align: index === 0 ? "center" : "right", weight: 900 });
    x += widths[index];
  });
  return y + profile.totalHeight;
}

function drawClosing(context, parsed, invoice, orderQr, startY, profile) {
  let y = startY;
  if (parsed.discounts.length) {
    setFont(context, profile.summarySize, 900);
    context.fillText(parsed.discounts.join("   |   "), pageLeft(profile), y, contentWidth(profile));
    y += profile.summaryGap;
  }
  y += 12;
  setFont(context, profile.wordsSize, 900);
  y += drawWrapped(context, parsed.words, pageLeft(profile), y, contentWidth(profile), profile.wordsLine) + profile.wordsAfter;
  drawRule(context, y, profile);
  y += 28;
  if (orderQr) {
    const size = 260;
    context.drawImage(orderQr, pageLeft(profile), y, size, size);
    setFont(context, profile.summarySize, 900);
    drawWrapped(context, textOf(invoice, ".invoice-a5-order-qr div"), pageLeft(profile) + size + 28, y + 60, contentWidth(profile) - size - 28, profile.summaryLine);
    y += size + 30;
  }
  const half = contentWidth(profile) / 2;
  setFont(context, profile.footerSize, 900);
  parsed.buyer.forEach((line, index) => drawWrapped(context, line, pageLeft(profile), y + (index * profile.footerGap), half, profile.footerLine, { align: "center" }));
  parsed.seller.forEach((line, index) => drawWrapped(context, line, pageLeft(profile) + half, y + (index * profile.footerGap), half, profile.footerLine, { align: "center" }));
}

function measureClosingHeight(context, parsed, orderQr, profile) {
  const summaryHeight = parsed.discounts.length ? profile.summaryGap : 0;
  setFont(context, profile.wordsSize, 900);
  const wordsHeight = wrapLines(context, parsed.words, contentWidth(profile)).length * profile.wordsLine;
  const footerHeight = Math.max(parsed.buyer.length, parsed.seller.length, 1) * profile.footerGap;
  return summaryHeight + 12 + wordsHeight + profile.wordsAfter + 28 + (orderQr ? 290 : 0) + footerHeight;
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
  const profile = paperSize === "A4" ? PRINT_PROFILES.A4 : PRINT_PROFILES.A5;
  const parsed = parseInvoice(invoice);
  const pages = [makePage()];
  let page = pages[0];
  let y = drawMeta(page.context, invoice, drawHeader(page.context, invoice, generalQr, profile), profile);
  y = drawTableHeader(page.context, y, profile);
  parsed.rows.forEach((row) => {
    const height = rowHeight(page.context, row, profile);
    if (y + height > PAGE_HEIGHT - profile.bottomGuard) { page = makePage(); pages.push(page); y = drawTableHeader(page.context, profile.top, profile); }
    y = drawDataRow(page.context, row, y, height, profile);
  });
  const closingHeight = measureClosingHeight(page.context, parsed, orderQr, profile);
  if (y + profile.totalHeight + 24 + closingHeight > PAGE_HEIGHT - profile.side) { page = makePage(); pages.push(page); y = drawTableHeader(page.context, profile.top, profile); }
  y = drawTotalRow(page.context, parsed.total, y, profile) + 24;
  drawClosing(page.context, parsed, invoice, orderQr, y, profile);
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
