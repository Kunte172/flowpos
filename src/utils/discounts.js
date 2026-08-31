export function calculateDiscount(base, type, value) {
  const safeBase = Math.max(0, Math.floor(Number(base) || 0));
  const safeValue = Math.max(0, Math.floor(Number(value) || 0));
  const discountAmount = type === "PERCENT"
    ? Math.floor((safeBase * Math.min(safeValue, 100)) / 100)
    : type === "AMOUNT"
      ? Math.min(safeValue, safeBase)
      : 0;
  return { discountAmount, total: safeBase - discountAmount };
}

export function calculateCheckoutTotals(cart, itemDiscounts, orderDiscountType, orderDiscountValue) {
  const lines = cart.map((item) => {
    const grossSubtotal = item.price * item.quantity;
    const discount = itemDiscounts[item.id] || { discountType: "NONE", discountValue: 0 };
    const { discountAmount, total } = calculateDiscount(grossSubtotal, discount.discountType, discount.discountValue);
    return {
      ...item,
      grossSubtotal,
      discountType: discount.discountType,
      discountValue: Math.max(0, Math.floor(Number(discount.discountValue) || 0)),
      discountAmount,
      subtotal: total,
    };
  });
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
