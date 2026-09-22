const QUANTITY_SCALE = 1_000_000;

export function roundBaseQuantity(value) {
  return Math.round(Number(value) * QUANTITY_SCALE) / QUANTITY_SCALE;
}

export function roundSaleQuantity(value) {
  return Math.round(Number(value) * 1_000) / 1_000;
}
