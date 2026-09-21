const DAY_MS = 24 * 60 * 60 * 1_000;
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1_000;
const SEASONAL_TERMS = ["ao mua", "may suoi", "den suoi", "quat", "chong nong", "suoi am"];

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round(value, digits = 1) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function ageInDays(value, now) {
  if (!value) return 1;
  return Math.max(1, Math.ceil((now.getTime() - new Date(value).getTime()) / DAY_MS));
}

function dayKey(value) {
  return new Date(new Date(value).getTime() + VIETNAM_OFFSET_MS).toISOString().slice(0, 10);
}

function normalizeVietnamese(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLocaleLowerCase("vi")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function looksSeasonal(product) {
  const haystack = ` ${normalizeVietnamese(`${product.name} ${product.category}`)} `;
  return SEASONAL_TERMS.some((term) => haystack.includes(` ${term} `));
}

function confidenceFor(row) {
  if (row.unitsSold === 0) {
    if (row.observedDays >= 90) return "HIGH";
    if (row.observedDays >= 30) return "MEDIUM";
    return "LOW";
  }
  if (row.observedDays >= 60 && row.salesDays >= 6 && row.unitsSold >= 10) return "HIGH";
  if (row.observedDays >= 21 && row.salesDays >= 2 && row.unitsSold >= 3) return "MEDIUM";
  return "LOW";
}

export function buildInventoryVelocity({
  products = [],
  orders = [],
  inbound = [],
  latestInbound = [],
  requestedDays = 30,
  storeCreatedAt,
  now = new Date(),
  truncated = false,
}) {
  const days = [7, 30, 90].includes(Number(requestedDays)) ? Number(requestedDays) : 30;
  const storeObservedDays = Math.min(days, ageInDays(storeCreatedAt, now));
  const sales = new Map();

  for (const order of orders) {
    for (const item of order.items || []) {
      if (!item.productId) continue;
      const current = sales.get(item.productId) || {
        unitsSold: 0,
        revenue: 0,
        orderIds: new Set(),
        saleDays: new Set(),
        lastSaleAt: null,
      };
      // Mọi chỉ số tồn kho và tốc độ bán dùng đơn vị chính của sản phẩm.
      // Đơn cũ chưa có baseQuantity vẫn tương thích qua quantity.
      current.unitsSold += number(item.baseQuantity ?? item.quantity);
      current.revenue += number(item.subtotal);
      current.orderIds.add(order.id || order.code || `${order.createdAt}-${item.productId}`);
      current.saleDays.add(dayKey(order.createdAt));
      if (!current.lastSaleAt || new Date(order.createdAt) > current.lastSaleAt) current.lastSaleAt = new Date(order.createdAt);
      sales.set(item.productId, current);
    }
  }

  const inboundMap = new Map(inbound.map((item) => [item.productId, {
    quantity: number(item.quantity),
    lastInboundAt: item.lastInboundAt ? new Date(item.lastInboundAt) : null,
  }]));
  const latestInboundMap = new Map(latestInbound.map((item) => [item.productId, item.lastInboundAt ? new Date(item.lastInboundAt) : null]));
  const maxUnits = Math.max(...products.map((product) => sales.get(product.id)?.unitsSold || 0), 1);

  const rows = products.map((product) => {
    const sale = sales.get(product.id);
    const periodInbound = inboundMap.get(product.id) || { quantity: 0, lastInboundAt: null };
    const observedDays = Math.min(storeObservedDays, days, ageInDays(product.createdAt, now));
    const unitsSold = sale?.unitsSold || 0;
    const salesDays = sale?.saleDays.size || 0;
    const ordersCount = sale?.orderIds.size || 0;
    const stock = Math.max(0, number(product.stock));
    const minStock = Math.max(0, number(product.minStock));
    const dailyRate = unitsSold / observedDays;
    const weeklyDemand = round(dailyRate * 7, 1);
    const stockCoverDays = dailyRate > 0 ? round(stock / dailyRate, 1) : null;
    const sellThrough = unitsSold > 0 ? round((unitsSold / Math.max(1, unitsSold + stock)) * 100, 1) : 0;
    const frequency = Math.min(1, salesDays / Math.min(7, observedDays));
    const unitStrength = Math.log1p(unitsSold) / Math.log1p(maxUnits);
    const velocityScore = Math.round((unitStrength * 0.55 + (sellThrough / 100) * 0.25 + frequency * 0.2) * 100);
    const recommendedQuantity = Math.max(0, Math.ceil(weeklyDemand + minStock - stock));
    const seasonalHint = looksSeasonal(product);
    const lastInboundAt = latestInboundMap.get(product.id) || periodInbound.lastInboundAt || null;
    const stockAgeDays = Math.min(observedDays, ageInDays(lastInboundAt || product.createdAt, now));
    const isFast = unitsSold >= 2 && (salesDays >= 2 || unitsSold >= 4);
    const needsReorder = unitsSold > 0 && recommendedQuantity > 0 && (
      stock === 0 || stock <= minStock || (isFast && stockCoverDays !== null && stockCoverDays <= 7)
    );
    const slowThreshold = seasonalHint ? 90 : 30;
    const hasEnoughSlowEvidence = observedDays >= slowThreshold && stockAgeDays >= slowThreshold;
    const isSlow = stock > 0 && hasEnoughSlowEvidence && (
      unitsSold === 0 || (stockCoverDays !== null && stockCoverDays >= 60 && salesDays <= 2)
    );
    const row = {
      id: product.id,
      sku: product.sku,
      name: product.name,
      category: product.category,
      unit: product.unit,
      stock,
      minStock,
      observedDays,
      unitsSold,
      revenue: sale?.revenue || 0,
      orders: ordersCount,
      salesDays,
      dailyRate: round(dailyRate, 2),
      weeklyDemand,
      sellThrough,
      stockCoverDays,
      stockAgeDays,
      inboundUnits: periodInbound.quantity,
      recommendedQuantity,
      velocityScore,
      seasonalHint,
      lastSaleAt: sale?.lastSaleAt?.toISOString() || null,
      lastInboundAt: lastInboundAt?.toISOString() || null,
      isFast,
      needsReorder,
      isSlow,
    };
    return { ...row, confidence: confidenceFor(row) };
  });

  rows.sort((a, b) => Number(b.needsReorder) - Number(a.needsReorder)
    || Number(b.isFast) - Number(a.isFast)
    || b.velocityScore - a.velocityScore
    || b.unitsSold - a.unitsSold
    || a.name.localeCompare(b.name, "vi"));

  const totalUnitsSold = rows.reduce((sum, row) => sum + row.unitsSold, 0);
  const totalRevenue = rows.reduce((sum, row) => sum + row.revenue, 0);
  return {
    generatedAt: now.toISOString(),
    periodDays: days,
    observedDays: storeObservedDays,
    dataConfidence: storeObservedDays >= 60 ? "HIGH" : storeObservedDays >= 21 ? "MEDIUM" : "LOW",
    truncated,
    summary: {
      products: rows.length,
      productsWithSales: rows.filter((row) => row.unitsSold > 0).length,
      totalUnitsSold,
      totalRevenue,
      fastMoving: rows.filter((row) => row.isFast).length,
      reorderCandidates: rows.filter((row) => row.needsReorder).length,
      slowMoving: rows.filter((row) => row.isSlow).length,
      seasonalHints: rows.filter((row) => row.seasonalHint).length,
    },
    products: rows,
  };
}
