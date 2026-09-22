export function calculateDiscount(base, type, value) {
  const safeBase = Math.max(0, Math.floor(Number(base) || 0));
  const safeValue = Math.max(0, Math.floor(Number(value) || 0));
  const discountAmount = type === "FINAL_TOTAL"
    ? Math.max(0, safeBase - Math.min(safeValue, safeBase))
    : type === "PERCENT"
    ? Math.floor((safeBase * Math.min(safeValue, 100)) / 100)
    : type === "AMOUNT"
      ? Math.min(safeValue, safeBase)
      : 0;
  return { discountAmount, total: safeBase - discountAmount };
}

function normalizedAdjustment(item, adjustment = {}) {
  if (adjustment.mode) return adjustment;
  if (adjustment.discountType === "PERCENT") return { mode: "PERCENT", direction: "DECREASE", reference: "SALE_PRICE", value: adjustment.discountValue };
  if (adjustment.discountType === "AMOUNT") return { mode: "AMOUNT", direction: "DECREASE", reference: "SALE_PRICE", value: adjustment.discountValue };
  return { mode: "NONE", direction: "DECREASE", reference: "SALE_PRICE", value: 0 };
}

export function calculateAdjustedLine(item, adjustment = {}) {
  const normalized = normalizedAdjustment(item, adjustment);
  const salePrice = Math.max(0, Math.floor(Number(item.price) || 0));
  const listPrice = Math.max(0, Math.floor(Number(item.listPrice) || 0));
  const quantity = Math.max(0.001, Number(item.quantity) || 1);
  if (normalized.mode === "NONE") {
    return {
      ...item,
      adjustment: { mode: "NONE", direction: "DECREASE", reference: "SALE_PRICE", value: 0 },
      priceReference: "SALE_PRICE",
      referencePrice: salePrice,
      finalUnitPrice: salePrice,
      price: salePrice,
      grossSubtotal: Math.round(salePrice * quantity),
      discountType: "NONE",
      discountValue: 0,
      discountAmount: 0,
      subtotal: Math.round(salePrice * quantity),
      priceDifference: 0,
      isDecrease: false,
      isIncrease: false,
    };
  }
  const priceReference = normalized.reference === "LIST_PRICE" && listPrice > 0 ? "LIST_PRICE" : "SALE_PRICE";
  const referencePrice = priceReference === "LIST_PRICE" ? listPrice : salePrice;
  const value = Math.max(0, Math.floor(Number(normalized.value) || 0));
  let finalUnitPrice = salePrice;

  if (normalized.mode === "FINAL_PRICE") finalUnitPrice = Math.min(value, 2_000_000_000);
  else if (normalized.mode === "PERCENT") {
    const percent = Math.min(value, 1000);
    const difference = Math.floor((referencePrice * percent) / 100);
    finalUnitPrice = normalized.direction === "INCREASE" ? referencePrice + difference : Math.max(0, referencePrice - difference);
  } else if (normalized.mode === "AMOUNT") {
    finalUnitPrice = normalized.direction === "INCREASE" ? referencePrice + value : Math.max(0, referencePrice - value);
  }

  finalUnitPrice = Math.min(finalUnitPrice, 2_000_000_000);
  const isDecrease = finalUnitPrice < referencePrice;
  const isIncrease = finalUnitPrice > referencePrice;
  const invoiceUnitPrice = isDecrease ? referencePrice : finalUnitPrice;
  const grossSubtotal = Math.round(invoiceUnitPrice * quantity);
  const discountAmount = isDecrease ? Math.round((referencePrice - finalUnitPrice) * quantity) : 0;
  const discountType = isDecrease && normalized.mode === "PERCENT" ? "PERCENT" : isDecrease ? "AMOUNT" : "NONE";
  const discountValue = discountType === "PERCENT" ? Math.min(value, 100) : discountAmount;

  return {
    ...item,
    adjustment: { ...normalized, reference: priceReference, value },
    priceReference,
    referencePrice,
    finalUnitPrice,
    price: invoiceUnitPrice,
    grossSubtotal,
    discountType,
    discountValue,
    discountAmount,
    subtotal: Math.round(finalUnitPrice * quantity),
    priceDifference: finalUnitPrice - referencePrice,
    isDecrease,
    isIncrease,
  };
}

export function calculateCheckoutTotals(cart, itemDiscounts, orderDiscountType, orderDiscountValue) {
  const lines = cart.map((item) => calculateAdjustedLine(item, itemDiscounts[item.id]));
  const grossSubtotal = lines.reduce((sum, line) => sum + line.grossSubtotal, 0);
  const itemDiscountAmount = lines.reduce((sum, line) => sum + line.discountAmount, 0);
  const subtotal = grossSubtotal - itemDiscountAmount;
  const orderDiscount = calculateDiscount(subtotal, orderDiscountType, orderDiscountValue);
  return {
    lines,
    grossSubtotal,
    itemDiscountAmount,
    subtotal,
    orderDiscountAmount: orderDiscount.discountAmount,
    total: orderDiscount.total,
  };
}
