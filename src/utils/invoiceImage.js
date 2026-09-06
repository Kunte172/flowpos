const A5_WIDTH_CSS = 559;
const A5_HEIGHT_CSS = 794;
const PRINT_SCALE = 1748 / A5_WIDTH_CSS;

const STYLE_PROPERTIES = [
  "display", "position", "box-sizing", "width", "height", "min-width", "min-height", "max-width", "max-height",
  "margin", "padding", "grid-template-columns", "grid-template-rows", "align-items", "justify-content", "gap",
  "flex-direction", "flex-wrap", "flex-grow", "flex-shrink", "align-self",
  "border", "border-width", "border-style", "border-color", "border-radius", "border-collapse", "border-spacing",
  "table-layout", "vertical-align", "overflow", "overflow-wrap", "word-break", "white-space", "object-fit",
  "font-family", "font-size", "font-style", "font-weight", "font-variant-numeric", "line-height", "letter-spacing",
  "text-align", "text-transform", "text-decoration", "color", "background", "background-color", "opacity",
];

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function embedImage(image) {
  if (!image.src || image.src.startsWith("data:")) return;
  try {
    const response = await fetch(image.src, { mode: "cors", credentials: "omit" });
    if (!response.ok) throw new Error("Không tải được QR");
    image.src = await blobToDataUrl(await response.blob());
    await image.decode?.();
  } catch {
    image.remove();
  }
}

function inlineStyles(root) {
  const nodes = [root, ...root.querySelectorAll("*")];
  const snapshots = nodes.map((node) => {
    const computed = window.getComputedStyle(node);
    return STYLE_PROPERTIES.map((property) => [property, computed.getPropertyValue(property)]);
  });
  nodes.forEach((node, index) => {
    snapshots[index].forEach(([property, value]) => node.style.setProperty(property, value));
  });
}

function loadSvgImage(svg) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Không dựng được ảnh hóa đơn A5."));
    };
    image.src = url;
  });
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => {
    if (blob) resolve(blob);
    else reject(new Error("Không tạo được tệp hóa đơn A5."));
  }, "image/png"));
}

function downloadFiles(files) {
  files.forEach((file, index) => {
    window.setTimeout(() => {
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 2_000);
    }, index * 300);
  });
}

export async function createA5InvoiceFiles(printPortal, orderId) {
  const source = printPortal?.querySelector(".invoice-document");
  if (!source) throw new Error("Không tìm thấy nội dung hóa đơn để xuất A5.");

  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;width:148mm;background:#fff;z-index:-1;";
  const invoice = source.cloneNode(true);
  invoice.classList.remove("invoice-paper-a4", "invoice-print-root");
  invoice.classList.add("invoice-paper-a5");
  invoice.style.cssText = "display:block;width:148mm;max-width:none;min-height:210mm;margin:0;padding:7mm;background:#fff;box-shadow:none;";
  host.appendChild(invoice);
  document.body.appendChild(host);

  try {
    await Promise.all([...invoice.querySelectorAll("img")].map(embedImage));
    await document.fonts?.ready;
    inlineStyles(invoice);

    const renderWidth = Math.max(A5_WIDTH_CSS, Math.ceil(invoice.scrollWidth));
    const renderHeight = Math.max(A5_HEIGHT_CSS, Math.ceil(invoice.scrollHeight));
    const serialized = new XMLSerializer().serializeToString(invoice);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${renderWidth}" height="${renderHeight}" viewBox="0 0 ${renderWidth} ${renderHeight}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${renderWidth}px;height:${renderHeight}px;background:#fff">${serialized}</div></foreignObject></svg>`;
    const rendered = await loadSvgImage(svg);

    const fullCanvas = document.createElement("canvas");
    fullCanvas.width = Math.ceil(renderWidth * PRINT_SCALE);
    fullCanvas.height = Math.ceil(renderHeight * PRINT_SCALE);
    const fullContext = fullCanvas.getContext("2d", { alpha: false });
    fullContext.fillStyle = "#fff";
    fullContext.fillRect(0, 0, fullCanvas.width, fullCanvas.height);
    fullContext.drawImage(rendered, 0, 0, fullCanvas.width, fullCanvas.height);

    const pageWidth = 1748;
    const pageHeight = 2480;
    const pageCount = Math.ceil(fullCanvas.height / pageHeight);
    const safeOrderId = String(orderId || "hoa-don").replace(/[^a-z0-9_-]+/gi, "-");
    const files = [];
    for (let page = 0; page < pageCount; page += 1) {
      const pageCanvas = document.createElement("canvas");
      pageCanvas.width = pageWidth;
      pageCanvas.height = pageHeight;
      const context = pageCanvas.getContext("2d", { alpha: false });
      context.fillStyle = "#fff";
      context.fillRect(0, 0, pageWidth, pageHeight);
      context.drawImage(fullCanvas, 0, page * pageHeight, pageWidth, Math.min(pageHeight, fullCanvas.height - page * pageHeight), 0, 0, pageWidth, Math.min(pageHeight, fullCanvas.height - page * pageHeight));
      const suffix = pageCount > 1 ? `-trang-${page + 1}` : "";
      files.push(new File([await canvasToBlob(pageCanvas)], `hoa-don-${safeOrderId}-A5${suffix}.png`, { type: "image/png" }));
    }
    return files;
  } finally {
    host.remove();
  }
}

export async function shareA5Invoice(printPortal, orderId) {
  const files = await createA5InvoiceFiles(printPortal, orderId);
  const shareData = { files, title: `Hóa đơn ${orderId} khổ A5`, text: "Mở bằng Canon PRINT và chọn Output Size A5." };
  if (navigator.share && navigator.canShare?.({ files })) {
    await navigator.share(shareData);
    return "shared";
  }
  downloadFiles(files);
  return "downloaded";
}
