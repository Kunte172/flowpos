const baseUrl = String(process.env.FLOWPOS_API_URL || "").replace(/\/$/, "");

if (!baseUrl) {
  console.error("Thiếu FLOWPOS_API_URL. Ví dụ: $env:FLOWPOS_API_URL='https://flowpos-api.onrender.com'");
  process.exit(1);
}

const response = await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(90_000) });
const data = await response.json().catch(() => ({}));
if (!response.ok || data.status !== "ok" || data.schema !== "ready") {
  console.error("Cloud health check thất bại:", response.status, data);
  process.exit(1);
}

console.log("FlowPOS cloud sẵn sàng:", data);
