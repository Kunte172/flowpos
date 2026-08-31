import { HttpError } from "./http-error.js";

export function calculateDiscount(subtotal, discountType, discountValue) {
  if (discountType === "PERCENT" && discountValue > 100) {
    throw new HttpError(422, "Chiết khấu phần trăm không được vượt quá 100%.");
  }
  const discountAmount = discountType === "PERCENT"
    ? Math.floor((subtotal * discountValue) / 100)
    : discountType === "AMOUNT"
      ? Math.min(discountValue, subtotal)
      : 0;
  return { discountAmount, total: subtotal - discountAmount };
}

export function calculateOrderTotals(lines, discountType, discountValue) {
  const grossSubtotal = lines.reduce((sum, line) => sum + line.grossSubtotal, 0);
  const itemDiscountAmount = lines.reduce((sum, line) => sum + line.discountAmount, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.subtotal, 0);
  const orderDiscount = calculateDiscount(subtotal, discountType, discountValue);
  return {
    grossSubtotal,
    itemDiscountAmount,
    subtotal,
    orderDiscountAmount: orderDiscount.discountAmount,
    total: orderDiscount.total,
  };
}
