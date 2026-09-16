export function normalizeSearchWithDiacritics(value) {
  return String(value || "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("vi");
}

export function normalizeSearch(value) {
  return normalizeSearchWithDiacritics(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .normalize("NFC");
}

export function normalizeProductCode(value) {
  return normalizeSearch(value)
    .replace(/\s+/g, "")
    .replace(/\d+/g, (digits) => String(Number.parseInt(digits, 10) || 0));
}

function tokenPairs(value) {
  const accented = normalizeSearchWithDiacritics(value).split(" ").filter(Boolean);
  const folded = accented.map((token) => normalizeSearch(token));
  return accented.map((token, index) => ({ accented: token, folded: folded[index], strictAccent: token !== folded[index] }));
}

function wordPairs(value) {
  const accented = normalizeSearchWithDiacritics(value).split(" ").filter(Boolean);
  return accented.map((word) => ({ accented: word, folded: normalizeSearch(word) }));
}

function numericGroups(value) {
  return String(value || "").match(/\d+/g)?.map((digits) => String(Number.parseInt(digits, 10) || 0)) || [];
}

function tokenMatchesWord(token, word) {
  const needle = token.strictAccent ? token.accented : token.folded;
  const candidate = token.strictAccent ? word.accented : word.folded;
  if (candidate === needle || candidate.startsWith(needle)) return true;

  // Mã rút gọn: SP125 khớp SP000125. Một số đơn lẻ chỉ khớp nhóm mã
  // tương ứng (1 khớp C1), không khớp tùy ý với 21 hoặc 110.
  if (!token.strictAccent && /\d/.test(needle)) {
    const normalizedNeedle = normalizeProductCode(needle);
    const normalizedCandidate = normalizeProductCode(candidate);
    if (normalizedCandidate === normalizedNeedle || normalizedCandidate.startsWith(normalizedNeedle)) return true;

    if (/^\d+$/.test(needle)) {
      const groups = numericGroups(candidate);
      const normalizedNumber = String(Number.parseInt(needle, 10) || 0);
      if (groups.includes(normalizedNumber)) return true;
      if (needle.length >= 3 && groups.some((group) => group.includes(normalizedNumber))) return true;
    }
  }

  return false;
}

function initials(value) {
  return normalizeSearch(value).split(" ").filter(Boolean).map((word) => word[0]).join("");
}

function tokensMatch(value, query, acronymSource = value) {
  const words = wordPairs(value);
  const tokens = tokenPairs(query);
  const acronym = initials(acronymSource);
  if (!tokens.length) return true;

  return tokens.every((token) => words.some((word) => tokenMatchesWord(token, word))
    || (!token.strictAccent && token.folded.length >= 2 && /^[a-z]+$/.test(token.folded) && acronym.startsWith(token.folded)));
}

export function matchesSearchTokens(value, query, options = {}) {
  return tokensMatch(value, query, options.acronymSource ?? value);
}

function consecutiveMatchIndex(value, query) {
  const words = wordPairs(value);
  const tokens = tokenPairs(query);
  if (!tokens.length || tokens.length > words.length) return -1;
  for (let start = 0; start <= words.length - tokens.length; start += 1) {
    if (tokens.every((token, index) => tokenMatchesWord(token, words[start + index]))) return start;
  }
  return -1;
}

function orderedMatch(value, query) {
  const words = wordPairs(value);
  const tokens = tokenPairs(query);
  let cursor = 0;
  let start = -1;
  let end = -1;
  for (const token of tokens) {
    const relativeIndex = words.slice(cursor).findIndex((word) => tokenMatchesWord(token, word));
    if (relativeIndex < 0) return null;
    const index = cursor + relativeIndex;
    if (start < 0) start = index;
    end = index;
    cursor = index + 1;
  }
  return { start, gaps: Math.max(0, end - start - tokens.length + 1) };
}

export function searchRelevance({ primary = "", code = "", fields = [] }, query) {
  const normalizedQuery = normalizeSearchWithDiacritics(query);
  if (!normalizedQuery) return 0;
  const searchable = [primary, code, ...fields].filter(Boolean).join(" ");
  if (!tokensMatch(searchable, query, primary)) return -1;

  const queryTokens = tokenPairs(query);
  const primaryWords = wordPairs(primary);
  const exactPrimary = queryTokens.length === primaryWords.length
    && queryTokens.every((token, index) => {
      const needle = token.strictAccent ? token.accented : token.folded;
      const candidate = token.strictAccent ? primaryWords[index]?.accented : primaryWords[index]?.folded;
      return candidate === needle;
    });
  if (exactPrimary) return 1_000;

  const consecutiveIndex = consecutiveMatchIndex(primary, query);
  if (consecutiveIndex === 0) return 900;

  const normalizedCode = normalizeProductCode(code);
  const normalizedQueryCode = normalizeProductCode(query);
  if (normalizedCode && normalizedQueryCode && normalizedCode === normalizedQueryCode) return 850;
  if (normalizedCode && normalizedQueryCode
    && (normalizedCode.startsWith(normalizedQueryCode) || normalizedCode.endsWith(normalizedQueryCode))) return 800;

  const ordered = orderedMatch(primary, query);
  if (ordered?.start === 0) return 780 - Math.min(ordered.gaps, 7) * 10;
  if (consecutiveIndex > 0) return 700;
  if (ordered) return 680 - Math.min(ordered.gaps, 7) * 10;
  const queryFolded = normalizeSearch(query).replace(/\s+/g, "");
  if (queryTokens.length === 1 && queryFolded.length >= 2 && initials(primary).startsWith(queryFolded)) return 600;
  return 500;
}
