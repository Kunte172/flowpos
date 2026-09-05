export function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("vi");
}

export function matchesSearchTokens(value, query) {
  const searchable = normalizeSearch(value);
  const tokens = normalizeSearch(query).split(" ").filter(Boolean);
  return tokens.every((token) => searchable.includes(token));
}
