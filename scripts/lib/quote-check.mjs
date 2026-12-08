// Shared quote verification for PDF evidence.
// A quote passes at one of three levels:
//   exact    — normalized quote is a contiguous substring of the PDF text
//   fragment — every punctuation-separated fragment (length >= 5) is present
//   tolerant — remaining fragments that contain digits/U+FFFD still match after
//              stripping digits, replacement chars and dashes on both sides
// PDF text layers sometimes drop digits or individual glyphs; tolerant matches
// must be confirmed against the rendered page and marked with a note.

const WS_RE = new RegExp(
  "[\\s\\u0000-\\u001f\\u007f\\u00a0\\u200b\\u2028\\u2029\\u3000\\ufeff]+",
  "g"
);
const PUNCT_RE = new RegExp(
  "[\\u3000-\\u303f\\uff01-\\uff20\\uff3b-\\uff40\\uff5b-\\uff65" +
    ",;:!?()\\[\\]{}<>/\\\\|\"'`~@#$%^&*+=_\\u2010-\\u2015\\u2026\\u00b7\\u30fb]+"
);
const DIGITISH_RE = /[0-9�]/g;
const LOOSE_RE = /[0-9�‐-―−-]/g;
const DECIMAL = "\u0001";

export function normalize(s) {
  return String(s == null ? "" : s)
    .normalize("NFKC")
    .replace(WS_RE, "");
}

function loose(s) {
  return s.replace(LOOSE_RE, "");
}

function fragments(normalizedQuote) {
  const protectedQuote = normalizedQuote.replace(
    /(\d)\.(\d)/g,
    `$1${DECIMAL}$2`
  );
  return protectedQuote
    .split(PUNCT_RE)
    .map((f) => f.replace(new RegExp(DECIMAL, "g"), "."))
    .filter((f) => f.length >= 5);
}

/**
 * @param {string} quote
 * @param {string} pdfText full extracted text (not normalized)
 * @returns {{level: "exact"|"fragment"|"tolerant"|"fail", missing: string[]}}
 */
export function checkQuote(quote, pdfText) {
  const q = normalize(quote);
  const text = normalize(pdfText);
  if (!q) return { level: "exact", missing: [] };
  if (text.includes(q)) return { level: "exact", missing: [] };

  const frags = fragments(q);
  const textLoose = loose(text);
  const missing = [];
  let tolerant = false;

  for (const fragment of frags) {
    if (text.includes(fragment)) continue;
    if (DIGITISH_RE.test(fragment)) {
      DIGITISH_RE.lastIndex = 0;
      const stripped = loose(fragment);
      if (stripped.length >= 8 && textLoose.includes(stripped)) {
        tolerant = true;
        continue;
      }
    }
    DIGITISH_RE.lastIndex = 0;
    missing.push(fragment);
  }

  if (missing.length === 0) {
    return { level: tolerant ? "tolerant" : "fragment", missing: [] };
  }
  return { level: "fail", missing };
}
