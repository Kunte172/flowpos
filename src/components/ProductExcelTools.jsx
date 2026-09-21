import { ChevronDown, ChevronUp, Download, FileDown, FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import { useRef, useState } from "react";

const loadXlsx = () => import("xlsx");

const COLUMNS = [
  { key: "sku", label: "Mã sản phẩm", required: false },
  { key: "name", label: "Tên sản phẩm*", required: true },
  { key: "category", label: "Nhóm sản phẩm*", required: true },
  { key: "unit", label: "Đơn vị", required: false },
  { key: "secondaryUnit", label: "Đơn vị bán quy đổi", required: false },
  { key: "conversionFactor", label: "Hệ số quy đổi", required: false },
  { key: "listPrice", label: "Giá niêm yết", required: false },
  { key: "purchaseDiscountPercent", label: "CK giá nhập (%)", required: false },
  { key: "purchasePrice", label: "Giá nhập*", required: true },
  { key: "saleDiscountPercent", label: "CK giá bán (%)", required: false },
  { key: "price", label: "Giá bán*", required: true },
  { key: "stock", label: "Tồn kho*", required: true },
  { key: "minStock", label: "Tồn tối thiểu*", required: true },
  { key: "businessStatus", label: "Trạng thái kinh doanh", required: false },
];

const HEADER_ALIASES = {
  sku: ["ma san pham", "ma san pham*", "sku"],
  name: ["ten san pham", "ten san pham*", "ten vat tu"],
  category: ["nhom san pham", "nhom san pham*", "nhom", "danh muc"],
  unit: ["don vi", "don vi*", "don vi tinh"],
  secondaryUnit: ["don vi ban quy doi", "don vi quy doi", "don vi phu"],
  conversionFactor: ["he so quy doi", "quy doi", "so don vi quy doi"],
  listPrice: ["gia niem yet", "gia niem yet*", "gia goc"],
  purchaseDiscountPercent: ["ck gia nhap (%)", "ck gia nhap", "chiet khau gia nhap"],
  purchasePrice: ["gia nhap", "gia nhap*", "gia von"],
  saleDiscountPercent: ["ck gia ban (%)", "ck gia ban", "chiet khau gia ban"],
  price: ["gia ban", "gia ban*", "gia"],
  stock: ["ton kho", "ton kho*", "so luong ton"],
  minStock: ["ton toi thieu", "ton toi thieu*", "nguong ton"],
  businessStatus: ["trang thai kinh doanh", "dung kinh doanh", "ngung kinh doanh", "trang thai ban"],
};

function normalizeText(value) {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase("vi")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ");
}

function parseWholeNumber(value, field, rowNumber) {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0) return value;
  const compact = String(value ?? "").trim().replace(/[^0-9-]/g, "");
  const number = Number(compact);
  if (!compact || !Number.isSafeInteger(number) || number < 0) {
    throw new Error(`Dòng ${rowNumber}: ${field} phải là số nguyên từ 0 trở lên.`);
  }
  return number;
}

function parseOptionalWholeNumber(value, field, rowNumber) {
  if (String(value ?? "").trim() === "") return null;
  const result = parseWholeNumber(value, field, rowNumber);
  return result > 0 ? result : null;
}

function parseDecimal(value, field, rowNumber, { optional = false, min = 0 } = {}) {
  const raw = String(value ?? "").trim();
  if (!raw && optional) return null;
  const number = Number(raw.replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(number) || number < min || number > 10_000_000) throw new Error(`Dòng ${rowNumber}: ${field} phải là số từ ${min.toLocaleString("vi-VN")} trở lên.`);
  return Math.round(number * 1_000_000) / 1_000_000;
}

function parsePercent(value, field, rowNumber) {
  if (String(value ?? "").trim() === "") return 0;
  const number = Number(String(value).replace("%", "").replace(",", ".").trim());
  if (!Number.isFinite(number) || number < 0 || number > 100) throw new Error(`Dòng ${rowNumber}: ${field} phải từ 0 đến 100.`);
  return number;
}

function parseBusinessStatus(value, rowNumber) {
  const normalized = normalizeText(value);
  if (!normalized) return undefined;
  if (["dang kinh doanh", "dang ban", "co", "true", "1"].includes(normalized)) return true;
  if (["ngung kinh doanh", "dung kinh doanh", "ngung ban", "khong", "false", "0"].includes(normalized)) return false;
  throw new Error(`Dòng ${rowNumber}: trạng thái kinh doanh phải là “Đang kinh doanh” hoặc “Ngừng kinh doanh”.`);
}

function mapHeaderIndexes(headerRow) {
  const normalized = headerRow.map(normalizeText);
  return Object.fromEntries(Object.entries(HEADER_ALIASES).map(([key, aliases]) => [
    key,
    normalized.findIndex((header) => aliases.includes(header)),
  ]));
}

function parseWorkbook(arrayBuffer, XLSX) {
  const workbook = XLSX.read(arrayBuffer, { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) throw new Error("File Excel không có trang tính dữ liệu.");
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "", raw: true });
  if (!rows.length) throw new Error("File Excel đang trống.");

  const indexes = mapHeaderIndexes(rows[0]);
  const missing = COLUMNS.filter((column) => column.required && indexes[column.key] < 0).map((column) => column.label);
  if (missing.length) throw new Error(`Thiếu cột: ${missing.join(", ")}. Hãy dùng file mẫu FlowPOS.`);

  const products = [];
  const errors = [];
  const seen = new Set();
  rows.slice(1).forEach((row, index) => {
    const rowNumber = index + 2;
    if (!row.some((cell) => String(cell ?? "").trim())) return;
    try {
      const sku = String(row[indexes.sku] ?? "").trim().toUpperCase();
      const name = String(row[indexes.name] ?? "").trim();
      const category = String(row[indexes.category] ?? "").trim();
      const unit = String(row[indexes.unit] ?? "").trim() || "Cái";
      const secondaryUnit = indexes.secondaryUnit >= 0 ? String(row[indexes.secondaryUnit] ?? "").trim() : "";
      const conversionFactor = indexes.conversionFactor >= 0 ? parseDecimal(row[indexes.conversionFactor], "hệ số quy đổi", rowNumber, { optional: true, min: 0.001 }) : null;
      const isForSale = indexes.businessStatus >= 0 ? parseBusinessStatus(row[indexes.businessStatus], rowNumber) : undefined;
      if (sku && (sku.length < 2 || sku.length > 40)) throw new Error(`Dòng ${rowNumber}: mã sản phẩm phải có 2–40 ký tự hoặc để trống.`);
      if (name.length < 2 || name.length > 160) throw new Error(`Dòng ${rowNumber}: tên sản phẩm phải có 2–160 ký tự.`);
      if (category.length < 2 || category.length > 80) throw new Error(`Dòng ${rowNumber}: nhóm sản phẩm phải có 2–80 ký tự.`);
      if (!unit || unit.length > 30) throw new Error(`Dòng ${rowNumber}: đơn vị không hợp lệ.`);
      if (secondaryUnit && secondaryUnit.length > 30) throw new Error(`Dòng ${rowNumber}: đơn vị quy đổi dài tối đa 30 ký tự.`);
      if (Boolean(secondaryUnit) !== Boolean(conversionFactor)) throw new Error(`Dòng ${rowNumber}: đơn vị quy đổi và hệ số phải được nhập cùng nhau.`);
      if (secondaryUnit && normalizeText(secondaryUnit) === normalizeText(unit)) throw new Error(`Dòng ${rowNumber}: đơn vị quy đổi phải khác đơn vị chính.`);
      if (sku && seen.has(sku)) throw new Error(`Dòng ${rowNumber}: mã ${sku} bị lặp trong file.`);
      if (sku) seen.add(sku);
      products.push({
        sku,
        name,
        category,
        unit,
        secondaryUnit: secondaryUnit || null,
        conversionFactor,
        listPrice: indexes.listPrice >= 0 ? parseOptionalWholeNumber(row[indexes.listPrice], "giá niêm yết", rowNumber) : null,
        purchaseDiscountPercent: indexes.purchaseDiscountPercent >= 0 ? parsePercent(row[indexes.purchaseDiscountPercent], "chiết khấu giá nhập", rowNumber) : 0,
        purchasePrice: parseWholeNumber(row[indexes.purchasePrice], "giá nhập", rowNumber),
        saleDiscountPercent: indexes.saleDiscountPercent >= 0 ? parsePercent(row[indexes.saleDiscountPercent], "chiết khấu giá bán", rowNumber) : 0,
        price: parseWholeNumber(row[indexes.price], "giá bán", rowNumber),
        stock: parseDecimal(row[indexes.stock], "tồn kho", rowNumber),
        minStock: parseDecimal(row[indexes.minStock], "tồn tối thiểu", rowNumber),
        ...(isForSale === undefined ? {} : { isForSale }),
      });
    } catch (error) {
      errors.push(error.message);
    }
  });
  if (products.length + errors.length > 5_000) throw new Error("Mỗi file được nhập tối đa 5.000 sản phẩm.");
  if (!products.length && !errors.length) throw new Error("File Excel chưa có dòng sản phẩm nào.");
  return { products, errors };
}

async function exportProducts(products) {
  const XLSX = await loadXlsx();
  const data = [COLUMNS.map((column) => column.label), ...products.map((product) => [
    product.sku,
    product.name,
    product.category,
    product.unit,
    product.secondaryUnit || "",
    product.conversionFactor || "",
    product.listPrice || "",
    product.purchaseDiscountPercent || 0,
    product.purchasePrice || 0,
    product.saleDiscountPercent || 0,
    product.price,
    product.stock,
    product.minStock,
    product.isForSale === false ? "Ngừng kinh doanh" : "Đang kinh doanh",
  ])];
  const sheet = XLSX.utils.aoa_to_sheet(data);
  sheet["!cols"] = [{ wch: 18 }, { wch: 34 }, { wch: 22 }, { wch: 12 }, { wch: 20 }, { wch: 16 }, { wch: 16 }, { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 16 }, { wch: 24 }];
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Sản phẩm");
  XLSX.writeFile(workbook, `flowpos-san-pham-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export default function ProductExcelTools({ products, canManage, onImport }) {
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [importing, setImporting] = useState(false);

  const chooseFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    setMessage("");
    setPreview(null);
    if (file.size > 15 * 1024 * 1024) {
      setError("File Excel phải nhỏ hơn 15 MB.");
      return;
    }
    try {
      const XLSX = await loadXlsx();
      const parsed = parseWorkbook(await file.arrayBuffer(), XLSX);
      setFileName(file.name);
      setPreview(parsed);
    } catch (readError) {
      setError(readError.message || "Không đọc được file Excel.");
    }
  };

  const confirmImport = async () => {
    if (!preview?.products.length || preview.errors.length) return;
    setImporting(true);
    setError("");
    try {
      const summary = await onImport(preview.products);
      setMessage(`Đã nhập ${summary.total} sản phẩm: thêm mới ${summary.created}, cập nhật ${summary.updated}.`);
      setPreview(null);
      setFileName("");
    } catch (requestError) {
      setError(requestError.message || "Không nhập được file Excel.");
    } finally {
      setImporting(false);
    }
  };

  const existingSkus = new Set(products.map((product) => product.sku));
  const previewCreated = preview?.products.filter((product) => !existingSkus.has(product.sku)).length || 0;
  const previewUpdated = preview?.products.filter((product) => existingSkus.has(product.sku)).length || 0;

  if (!open) {
    return <button type="button" aria-expanded="false" onClick={() => setOpen(true)} className="inline-flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-left shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 sm:w-auto">
      <span className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><FileSpreadsheet size={18} /></span><span><strong className="block text-sm text-slate-900">Nhập/Xuất Excel</strong><span className="mt-0.5 block text-xs text-slate-500">Cập nhật nhanh kho hàng</span></span></span>
      <ChevronDown size={18} className="shrink-0 text-slate-400" />
    </button>;
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><FileSpreadsheet size={20} /></span><div><h3 className="font-extrabold text-slate-900">Cập nhật kho bằng Excel</h3><p className="mt-1 text-sm text-slate-500">Tối đa 5.000 sản phẩm/file; đối chiếu và cập nhật bằng SKU.</p></div></div>
        <div className="flex flex-wrap gap-2">
          <a href="/mau-nhap-san-pham.xlsx" download className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-slate-600 hover:border-blue-200 hover:text-blue-700"><Download size={17} /> File mẫu</a>
          <button type="button" onClick={() => exportProducts(products)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-slate-600 hover:border-blue-200 hover:text-blue-700"><FileDown size={17} /> Xuất Excel</button>
          {canManage && <button type="button" onClick={() => inputRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"><Upload size={17} /> Nhập Excel</button>}
          <button type="button" aria-expanded="true" onClick={() => setOpen(false)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-bold text-slate-500 hover:bg-slate-50"><ChevronUp size={17} /> Thu gọn</button>
          <input ref={inputRef} type="file" accept=".xlsx,.xls" onChange={chooseFile} className="hidden" />
        </div>
      </div>

      {(error || message) && <div role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{error || message}</div>}

      {preview && <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-start justify-between gap-3"><div><p className="font-bold text-slate-900">{fileName}</p><p className="mt-1 text-sm text-slate-500">Thêm mới {previewCreated} · Cập nhật {previewUpdated} · Lỗi {preview.errors.length}</p></div><button type="button" onClick={() => setPreview(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white"><X size={18} /></button></div>
        {preview.errors.length > 0 ? <div className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700"><p className="font-bold">Sửa lỗi trước khi nhập:</p><ul className="mt-2 list-disc space-y-1 pl-5">{preview.errors.slice(0, 8).map((item) => <li key={item}>{item}</li>)}</ul>{preview.errors.length > 8 && <p className="mt-2">Còn {preview.errors.length - 8} lỗi khác.</p>}</div> : <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm font-semibold text-amber-800">Kiểm tra kỹ số “Tồn kho”: khi xác nhận, số trong Excel sẽ trở thành số tồn mới của từng SKU. Trạng thái để trống sẽ giữ nguyên với sản phẩm cũ và mặc định “Đang kinh doanh” với sản phẩm mới.</p>}
        <button type="button" disabled={importing || preview.errors.length > 0} onClick={confirmImport} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">{importing ? <Loader2 size={17} className="animate-spin" /> : <Upload size={17} />} Xác nhận nhập {preview.products.length} sản phẩm</button>
      </div>}
    </section>
  );
}
