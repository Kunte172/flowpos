const QUANTITY_SCALE = 1_000_000;

export function roundBaseQuantity(value) {
  return Math.round(Number(value) * QUANTITY_SCALE) / QUANTITY_SCALE;
}

export function roundSaleQuantity(value) {
  return Math.round(Number(value) * 1_000) / 1_000;
}

export function productConversion(product) {
  const factor = Number(product.conversionFactor || 0);
  const secondaryUnit = String(product.secondaryUnit || "").trim();
  if (!secondaryUnit || !Number.isFinite(factor) || factor <= 0) return null;
  return { secondaryUnit, factor };
}

export function resolveSaleUnit(product, requestedUnit, quantity) {
  const primaryUnit = String(product.unit || "").trim();
  const selectedUnit = String(requestedUnit || primaryUnit).trim();
  const conversion = productConversion(product);
  let unitFactor = 1;
  if (selectedUnit !== primaryUnit) {
    if (!conversion || selectedUnit !== conversion.secondaryUnit) {
      throw new Error(`${product.name} không hỗ trợ bán theo đơn vị ${selectedUnit || "đã chọn"}.`);
    }
    unitFactor = conversion.factor;
  }
  const saleQuantity = roundSaleQuantity(quantity);
  const baseQuantity = roundBaseQuantity(saleQuantity / unitFactor);
  if (!Number.isFinite(saleQuantity) || saleQuantity <= 0 || !Number.isFinite(baseQuantity) || baseQuantity <= 0) {
    throw new Error(`Số lượng ${product.name} không hợp lệ.`);
  }
  return {
    unit: selectedUnit,
    quantity: saleQuantity,
    baseQuantity,
    conversionFactor: unitFactor,
    availableQuantity: roundSaleQuantity(Number(product.stock) * unitFactor),
    price: Math.round(Number(product.price) / unitFactor),
    listPrice: product.listPrice ? Math.round(Number(product.listPrice) / unitFactor) : null,
    purchasePrice: Math.round(Number(product.purchasePrice) / unitFactor),
  };
}
