export function calculateProductPricing(input) {
  const listPrice = Number(input.listPrice) > 0 ? Math.round(Number(input.listPrice)) : null;
  const purchaseDiscountPercent = listPrice ? Math.min(100, Math.max(0, Number(input.purchaseDiscountPercent) || 0)) : 0;
  const useSaleDiscount = Boolean(listPrice) && input.saleDiscountPercent !== null;
  const saleDiscountPercent = useSaleDiscount ? Math.min(100, Math.max(0, Number(input.saleDiscountPercent) || 0)) : 0;
  return {
    listPrice,
    purchaseDiscountPercent,
    purchasePrice: listPrice
      ? Math.round(listPrice * (1 - purchaseDiscountPercent / 100))
      : Math.max(0, Math.round(Number(input.purchasePrice) || 0)),
    saleDiscountPercent,
    price: useSaleDiscount
      ? Math.round(listPrice * (1 - saleDiscountPercent / 100))
      : Math.max(0, Math.round(Number(input.price) || 0)),
  };
}
