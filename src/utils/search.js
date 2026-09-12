export function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("vi");
}

export function matchesSearchTokens(value, query) {
  const searchable = normalizeSearch(value);
  const words = searchable.split(" ").filter(Boolean);
  const compact = words.join("");
  const initials = words.map((word) => word[0]).join("");
  const tokens = normalizeSearch(query).split(" ").filter(Boolean);
  return tokens.every((token) => searchable.includes(token)
    || compact.includes(token)
    || (token.length >= 2 && initials.includes(token)));
}
