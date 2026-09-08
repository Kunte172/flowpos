import { HttpError } from "./http-error.js";

const AUTO_SKU_PATTERN = /^SP(\d{6})$/;
const AUTO_SKU_LIMIT = 999_999;

export function nextProductSku(existingSkus) {
  const used = new Set([...existingSkus].map((sku) => String(sku || "").trim().toUpperCase()));
  let nextNumber = 1;

  for (const sku of used) {
    const match = AUTO_SKU_PATTERN.exec(sku);
    if (match) nextNumber = Math.max(nextNumber, Number(match[1]) + 1);
  }

  while (nextNumber <= AUTO_SKU_LIMIT) {
    const sku = `SP${String(nextNumber).padStart(6, "0")}`;
    if (!used.has(sku)) return sku;
    nextNumber += 1;
  }

  throw new HttpError(409, "Đã sử dụng hết dải mã sản phẩm tự động SP000001-SP999999.");
}

export async function fillMissingProductSkus(tx, storeId, products) {
  if (!products.some((product) => !String(product.sku || "").trim())) return products;

  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`flowpos-product-sku:${storeId}`}))`;
  const existing = await tx.product.findMany({ where: { storeId }, select: { sku: true } });
  const used = new Set(existing.map((product) => product.sku.toUpperCase()));

  products.forEach((product) => {
    const sku = String(product.sku || "").trim().toUpperCase();
    if (sku) used.add(sku);
  });

  return products.map((product) => {
    const suppliedSku = String(product.sku || "").trim().toUpperCase();
    if (suppliedSku) return { ...product, sku: suppliedSku };
    const sku = nextProductSku(used);
    used.add(sku);
    return { ...product, sku };
  });
}
