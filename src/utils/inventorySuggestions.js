function unique(values) {
  return [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, "vi"));
}

export function buildInventorySuggestions(products) {
  const suppliers = new Map();
  for (const product of products) {
    const name = String(product.supplierName || "").trim();
    if (!name || name === "Chưa cập nhật") continue;
    const key = name.toLocaleLowerCase("vi");
    const current = suppliers.get(key);
    if (!current || (!current.phone && product.supplierPhone)) {
      suppliers.set(key, { name, phone: String(product.supplierPhone || "").trim() });
    }
  }
  return {
    categories: unique(products.map((product) => product.category)),
    units: unique(products.flatMap((product) => [product.unit, product.secondaryUnit])),
    suppliers: [...suppliers.values()].sort((a, b) => a.name.localeCompare(b.name, "vi")),
  };
}

export function findSupplier(suppliers, name) {
  const key = String(name || "").trim().toLocaleLowerCase("vi");
  return suppliers.find((supplier) => supplier.name.toLocaleLowerCase("vi") === key) || null;
}
