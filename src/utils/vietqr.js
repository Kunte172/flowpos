export function buildVietQrUrl(settings, amount, description) {
  if (!settings?.configured || !Number(amount)) return "";
  const safeDescription = String(description || "THANH TOAN")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);
  const base = `https://img.vietqr.io/image/${encodeURIComponent(settings.bankId)}-${encodeURIComponent(settings.accountNo)}-${encodeURIComponent(settings.template || "compact2")}.png`;
  const params = new URLSearchParams({
    amount: String(Math.round(Number(amount))),
    addInfo: safeDescription,
    accountName: settings.accountName,
  });
  return `${base}?${params.toString()}`;
}

export function buildGeneralVietQrUrl(settings) {
  if (!settings?.configured) return "";
  const base = `https://img.vietqr.io/image/${encodeURIComponent(settings.bankId)}-${encodeURIComponent(settings.accountNo)}-qr_only.png`;
  const params = new URLSearchParams({ accountName: settings.accountName });
  return `${base}?${params.toString()}`;
}
