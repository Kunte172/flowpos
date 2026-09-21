export function roundQuantity(value, digits = 3) {
  const factor = 10 ** digits;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

export function formatQuantity(value, digits = 3) {
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits }).format(Number(value) || 0);
}

export function unitOptions(product) {
  const primaryUnit = product.baseUnit || product.unit;
  const options = [{ unit: primaryUnit, factor: 1 }];
  const factor = Number(product.conversionFactor || 0);
  if (product.secondaryUnit && factor > 0) options.push({ unit: product.secondaryUnit, factor });
  return options;
}

function factorFor(product, unit) {
  return unitOptions(product).find((option) => option.unit === unit)?.factor || 1;
}

function priceFor(value, factor) {
  if (value === null || value === undefined || value === "") return null;
  return Math.round(Number(value) / factor);
}

export function createCartLine(product, selectedUnit = product.baseUnit || product.unit, requestedQuantity) {
  const factor = factorFor(product, selectedUnit);
  const baseUnit = product.baseUnit || product.unit;
  const baseStock = Number(product.baseStock ?? product.stock ?? 0);
  const basePrice = Number(product.basePrice ?? product.price ?? 0);
  const baseListPrice = product.baseListPrice ?? product.listPrice ?? null;
  const basePurchasePrice = Number(product.basePurchasePrice ?? product.purchasePrice ?? 0);
  const available = roundQuantity(baseStock * factor);
  const quantity = roundQuantity(Math.min(requestedQuantity ?? 1, available));
  return {
    ...product,
    baseUnit,
    baseStock,
    basePrice,
    baseListPrice: baseListPrice ? Number(baseListPrice) : null,
    basePurchasePrice,
    unit: selectedUnit,
    unitFactor: factor,
    stock: available,
    price: priceFor(basePrice, factor),
    listPrice: priceFor(baseListPrice, factor),
    purchasePrice: priceFor(basePurchasePrice, factor),
    quantity,
  };
}

export function switchCartLineUnit(item, selectedUnit, product = item) {
  const oldFactor = Number(item.unitFactor || 1);
  const baseQuantity = Number(item.quantity) / oldFactor;
  const refreshed = createCartLine(product, selectedUnit, 0);
  return {
    ...refreshed,
    quantity: roundQuantity(Math.min(baseQuantity * refreshed.unitFactor, refreshed.stock)),
  };
}

export function refreshCartLine(item, product) {
  const selectedUnit = unitOptions(product).some((option) => option.unit === item.unit) ? item.unit : product.unit;
  return switchCartLineUnit(item, selectedUnit, product);
}
