import { HttpError } from "./http-error.js";

export function calculateDiscount(subtotal, discountType, discountValue) {
  const safeSubtotal = Math.max(0, Math.round(Number(subtotal) || 0));
  if (discountType === "PERCENT" && discountValue > 100) {
    throw new HttpError(422, "Chiết khấu phần trăm không được vượt quá 100%.");
  }
  const discountAmount = discountType === "PERCENT"
    ? Math.floor((safeSubtotal * discountValue) / 100)
    : discountType === "AMOUNT"
      ? Math.min(discountValue, safeSubtotal)
      : 0;
  return { discountAmount, total: safeSubtotal - discountAmount };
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

export function calculateAdjustedOrderLine(product, item) {
  const quantity = Number(item.quantity);
  const salePrice = Number(product.price);
  const priceReference = item.priceReference === "LIST_PRICE" && product.listPrice ? "LIST_PRICE" : "SALE_PRICE";
  const referencePrice = priceReference === "LIST_PRICE" ? product.listPrice : salePrice;

  if (item.unitPrice === undefined) {
    const grossSubtotal = Math.round(salePrice * quantity);
    const lineDiscount = calculateDiscount(grossSubtotal, item.discountType, item.discountValue);
    return {
      price: salePrice,
      grossSubtotal,
      discountType: item.discountType,
      discountValue: item.discountType === "NONE" ? 0 : item.discountValue,
      discountAmount: lineDiscount.discountAmount,
      subtotal: lineDiscount.total,
    };
  }

  const finalUnitPrice = item.unitPrice;
  if (finalUnitPrice < referencePrice) {
    const discountAmount = Math.round((referencePrice - finalUnitPrice) * quantity);
    const discountType = item.discountType === "PERCENT" ? "PERCENT" : "AMOUNT";
    const discountValue = discountType === "PERCENT"
      ? Math.min(100, Math.round(((referencePrice - finalUnitPrice) * 100) / referencePrice))
      : discountAmount;
    return {
      price: referencePrice,
      grossSubtotal: Math.round(referencePrice * quantity),
      discountType,
      discountValue,
      discountAmount,
      subtotal: Math.round(finalUnitPrice * quantity),
    };
  }

  return {
    price: finalUnitPrice,
    grossSubtotal: Math.round(finalUnitPrice * quantity),
    discountType: "NONE",
    discountValue: 0,
    discountAmount: 0,
    subtotal: Math.round(finalUnitPrice * quantity),
  };
}
