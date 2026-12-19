// @ts-nocheck
// How many billed SMS a message becomes, so the compose boxes can show what
// each extra character costs. Plain (GSM-7) text fits 160 characters in one
// SMS and 153 per part once split; any emoji or other non-GSM character
// switches the whole message to 70 / 67.

const GSM_BASIC =
  "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?" +
  "¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
const GSM_EXTENDED = "^{}\\[~]|€\f";

// The text as the server sends it: whitespace collapsed, title in front.
export function composeSmsText(title, body) {
  const text = String(body ?? "").replace(/\s+/g, " ").trim();
  const heading = String(title ?? "").replace(/\s+/g, " ").trim();
  return heading ? `${heading}: ${text}` : text;
}

export function countSmsParts(text) {
  const value = String(text ?? "");
  let units = 0;
  let unicode = false;
  for (const char of value) {
    if (GSM_BASIC.includes(char)) units += 1;
    else if (GSM_EXTENDED.includes(char)) units += 2;
    else {
      unicode = true;
      break;
    }
  }
  if (unicode) units = value.length;
  const single = unicode ? 70 : 160;
  const perPart = unicode ? 67 : 153;
  const parts = units === 0 ? 0 : units <= single ? 1 : Math.ceil(units / perPart);
  const capacity = parts <= 1 ? single : parts * perPart;
  return { parts, unicode, left: Math.max(capacity - units, 0) };
}

// "2 SMS · 2× cost · KSh 1.60 each · 14 chars to 3 SMS"
export function describeSmsCost(text, pricePerPartKsh) {
  const { parts, unicode, left } = countSmsParts(text);
  if (parts === 0) return { label: "", parts };
  const price = Number(pricePerPartKsh);
  const bits = [parts === 1 ? "1 SMS" : `${parts} SMS · ${parts}× cost`];
  if (Number.isFinite(price) && price > 0) bits.push(`KSh ${(parts * price).toFixed(2)} each`);
  bits.push(`${left} chars to ${parts + 1} SMS`);
  if (unicode) bits.push("emoji/special letters: 70 per SMS");
  return { label: bits.join(" · "), parts };
}
