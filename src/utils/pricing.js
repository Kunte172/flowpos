export function calculateProductPricing(input) {
  const listPrice = Number(input.listPrice) > 0 ? Math.round(Number(input.listPrice)) : 0;
  const purchaseDiscountPercent = Math.min(100, Math.max(0, Number(input.purchaseDiscountPercent) || 0));
  const useSaleDiscount = Boolean(listPrice) && input.saleDiscountPercent !== null;
  const saleDiscountPercent = useSaleDiscount ? Math.min(100, Math.max(0, Number(input.saleDiscountPercent) || 0)) : 0;
  return {
    purchasePrice: listPrice
      ? Math.round(listPrice * (1 - purchaseDiscountPercent / 100))
      : Math.max(0, Math.round(Number(input.purchasePrice) || 0)),
    price: useSaleDiscount
      ? Math.round(listPrice * (1 - saleDiscountPercent / 100))
      : Math.max(0, Math.round(Number(input.price) || 0)),
  };
}
