const digits = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
const scales = ["", "nghìn", "triệu", "tỷ", "nghìn tỷ", "triệu tỷ"];

function readTriplet(value, forceHundreds = false) {
  const hundreds = Math.floor(value / 100);
  const tens = Math.floor((value % 100) / 10);
  const units = value % 10;
  const words = [];

  if (hundreds || forceHundreds) {
    words.push(digits[hundreds], "trăm");
    if (!tens && units) words.push("lẻ");
  }

  if (tens > 1) words.push(digits[tens], "mươi");
  else if (tens === 1) words.push("mười");

  if (units) {
    if (units === 1 && tens > 1) words.push("mốt");
    else if (units === 5 && tens > 0) words.push("lăm");
    else if (units === 4 && tens > 1) words.push("tư");
    else words.push(digits[units]);
  }

  return words.join(" ");
}

export function vietnameseMoneyWords(input) {
  const amount = Math.max(0, Math.round(Number(input) || 0));
  if (amount === 0) return "Không đồng";

  const groups = [];
  let remaining = amount;
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const words = [];
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const group = groups[index];
    if (!group) continue;
    const forceHundreds = index < groups.length - 1 && group < 100;
    words.push(readTriplet(group, forceHundreds));
    if (scales[index]) words.push(scales[index]);
  }

  const result = words.join(" ").replace(/\s+/g, " ").trim();
  return `${result.charAt(0).toUpperCase()}${result.slice(1)} đồng`;
}
