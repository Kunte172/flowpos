export function publicProduct(product) {
  if (!product) return product;
  return {
    ...product,
    stock: Number(product.stock),
    minStock: Number(product.minStock),
    conversionFactor: product.conversionFactor === null || product.conversionFactor === undefined
      ? null
      : Number(product.conversionFactor),
  };
}
