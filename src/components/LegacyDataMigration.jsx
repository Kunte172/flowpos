import { Database, Download, FileUp, Loader2, UploadCloud } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { apiFetch } from "../api/client";

const DATA_TYPES = ["products", "orders", "customers"];

function normalizeDataset(value, sourcePrefix = "Tệp JSON") {
  const data = value?.data && typeof value.data === "object" ? value.data : value;
  if (!data || typeof data !== "object") throw new Error("Tệp không chứa dữ liệu FlowPOS hợp lệ.");
  const dataset = {
    sourcePrefix: String(data.sourcePrefix || sourcePrefix),
    products: Array.isArray(data.products) ? data.products : [],
    orders: Array.isArray(data.orders) ? data.orders : [],
    customers: Array.isArray(data.customers) ? data.customers : [],
  };
  if (!DATA_TYPES.some((type) => dataset[type].length)) throw new Error("Không tìm thấy sản phẩm, đơn hàng hoặc khách hàng trong dữ liệu.");
  return dataset;
}

export function detectLegacyDatasets(currentStoreId) {
  const groups = new Map();
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (!key?.startsWith("flowpos.")) continue;
    const type = DATA_TYPES.find((item) => key.endsWith(`.${item}`));
    if (!type) continue;
    const prefix = key.slice(0, -(type.length + 1));
    try {
      const value = JSON.parse(window.localStorage.getItem(key));
      if (!Array.isArray(value)) continue;
      const current = groups.get(prefix) || { sourcePrefix: prefix, products: [], orders: [], customers: [] };
      current[type] = value;
      groups.set(prefix, current);
    } catch {
      // Bỏ qua khóa cũ bị hỏng; người dùng vẫn có thể nhập từ tệp JSON.
    }
  }
  return [...groups.values()].sort((left, right) => {
    const preferred = `flowpos.${currentStoreId}`;
    if (left.sourcePrefix === preferred) return -1;
    if (right.sourcePrefix === preferred) return 1;
    return DATA_TYPES.reduce((sum, type) => sum + right[type].length - left[type].length, 0);
  });
}

export function downloadLegacyJson(dataset) {
  const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ...dataset }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `flowpos-local-backup-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function LegacyDataMigration({ currentStoreId, onImported }) {
  const detected = useMemo(() => detectLegacyDatasets(currentStoreId), [currentStoreId]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [uploaded, setUploaded] = useState(null);
  const [importing, setImporting] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef(null);
  const dataset = uploaded || detected[selectedIndex] || null;

  const downloadCloudBackup = async () => {
    setBackingUp(true);
    setError("");
    setMessage("");
    try {
      const backup = await apiFetch("/api/setup/export-backup");
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `flowpos-cloud-backup-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage("Đã tạo bản sao lưu đầy đủ của cửa hàng.");
    } catch (requestError) {
      setError(requestError.message || "Không thể tạo bản sao lưu.");
    } finally {
      setBackingUp(false);
    }
  };

  const readFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    setMessage("");
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("Tệp vượt quá giới hạn 2 MB.");
      const value = JSON.parse(await file.text());
      setUploaded(normalizeDataset(value, file.name));
    } catch (fileError) {
      setUploaded(null);
      setError(fileError.message || "Không đọc được tệp JSON.");
    }
  };

  const importData = async () => {
    if (!dataset) return;
    const accepted = window.confirm("Dữ liệu sản phẩm và khách hàng trùng mã/tên sẽ được cập nhật theo bản local. Đơn hàng trùng mã sẽ được bỏ qua. Tiếp tục?");
    if (!accepted) return;
    setImporting(true);
    setError("");
    setMessage("");
    try {
      const { summary } = await apiFetch("/api/setup/import-local-storage", {
        method: "POST",
        body: JSON.stringify(dataset),
      });
      await onImported?.();
      setMessage(`Hoàn tất: ${summary.products.created} sản phẩm mới, ${summary.products.updated} sản phẩm cập nhật, ${summary.customers.created} khách hàng mới, ${summary.orders.created} đơn hàng mới; bỏ qua ${summary.orders.skipped} đơn trùng.`);
    } catch (requestError) {
      setError(requestError.message || "Không thể nhập dữ liệu lên PostgreSQL.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-blue-100 bg-blue-50/40 p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-blue-700 shadow-sm"><Database size={22} /></span>
          <div>
            <h3 className="font-extrabold text-slate-950">Chuyển dữ liệu localStorage lên Neon</h3>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">Chạy một lần bằng tài khoản Chủ cửa hàng. Công cụ chỉ đọc dữ liệu cũ; từ sau khi nhập, FlowPOS tiếp tục ghi dữ liệu qua API vào PostgreSQL.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={backingUp} onClick={downloadCloudBackup} className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-3.5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{backingUp ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />} Sao lưu toàn bộ</button>
          {dataset && <button type="button" onClick={() => downloadLegacyJson(dataset)} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm font-bold text-blue-700"><Download size={17} /> Sao lưu JSON</button>}
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-700"><FileUp size={17} /> Chọn tệp JSON</button>
          <input ref={fileRef} type="file" accept="application/json,.json" onChange={readFile} className="hidden" />
        </div>
      </div>

      {detected.length > 1 && !uploaded && (
        <label className="mt-4 block max-w-xl text-sm font-semibold text-slate-700">Nguồn dữ liệu phát hiện
          <select value={selectedIndex} onChange={(event) => setSelectedIndex(Number(event.target.value))} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal">
            {detected.map((item, index) => <option key={item.sourcePrefix} value={index}>{item.sourcePrefix}</option>)}
          </select>
        </label>
      )}

      {dataset ? (
        <div className="mt-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-3.5"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Sản phẩm</p><p className="mt-1 text-2xl font-black text-slate-900">{dataset.products.length}</p></div>
            <div className="rounded-xl bg-white p-3.5"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Đơn hàng</p><p className="mt-1 text-2xl font-black text-slate-900">{dataset.orders.length}</p></div>
            <div className="rounded-xl bg-white p-3.5"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">Khách hàng</p><p className="mt-1 text-2xl font-black text-slate-900">{dataset.customers.length}</p></div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" disabled={importing} onClick={importData} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">
              {importing ? <Loader2 className="animate-spin" size={18} /> : <UploadCloud size={18} />} {importing ? "Đang chuyển dữ liệu..." : "Đưa dữ liệu lên Neon"}
            </button>
            {uploaded && <button type="button" onClick={() => { setUploaded(null); if (fileRef.current) fileRef.current.value = ""; }} className="text-sm font-semibold text-slate-500">Dùng dữ liệu phát hiện trong trình duyệt</button>}
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-white px-4 py-3 text-sm text-slate-600">Không tìm thấy dữ liệu FlowPOS cũ trên tên miền hiện tại. Nếu dữ liệu nằm tại localhost, hãy mở bản cập nhật ở đúng địa chỉ localhost cũ để xuất JSON, sau đó chọn tệp JSON tại đây.</p>
      )}

      {(message || error) && <div role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{error || message}</div>}
    </section>
  );
}
