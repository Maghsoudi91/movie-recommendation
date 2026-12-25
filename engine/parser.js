// Persian & Multilingual Answer Parser for Adaptive Taste Discovery

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function toLatinDigits(input) {
  return String(input ?? '')
    .replace(/[۰-۹]/g, ch => String(FA_DIGITS.indexOf(ch)))
    .replace(/[٠-٩]/g, ch => String(AR_DIGITS.indexOf(ch)))
    .replace(/٫/g, '.');
}

export function normalizeText(s) {
  return toLatinDigits(s)
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u200c\s.,:;!?'"()[\]{}-]+/g, ' ')
    .trim();
}

/**
 * Parses compact Persian grouped answers like:
 *   "الف۳، ب۲، ج۷، د۴"
 *   "الف3 ب2،3 ج7 د2 و 3"
 * Returns { a: [3], b: [2], c: [7], d: [4] }
 */
export function parseGroupedAnswers(text) {
  const clean = toLatinDigits(text)
    .replace(/[،,;]+/g, ' ')
    .replace(/و/g, ' ')
    .replace(/هـ/g, 'ه');

  const keyMap = {
    'الف': 'a', 'ا': 'a', 'a': 'a',
    'ب': 'b', 'b': 'b',
    'ج': 'c', 'c': 'c',
    'د': 'd', 'd': 'd',
    'ه': 'e', 'e': 'e',
  };

  const result = {};
  const rx = /(الف|ب|ج|د|ه|[a-eA-E])\s*([\d\s]+)/g;
  let match;
  while ((match = rx.exec(clean)) !== null) {
    const key = keyMap[match[1].toLowerCase()];
    const nums = (match[2].match(/\d+/g) || []).map(Number).filter(n => n > 0);
    if (key && nums.length) {
      result[key] = [...new Set([...(result[key] || []), ...nums])];
    }
  }
  return result;
}

/**
 * Extracts a list of movie mentions from free text like:
 *   "از اینا فقط Se7en و Prisoners و Nobody رو دیدم"
 * Does NOT assume positive rating — caller stores them as status: "watched".
 */
export function extractWatchedTitles(text, candidateTitles = []) {
  const raw = toLatinDigits(text);
  const normRaw = normalizeText(raw);
  const found = [];

  if (candidateTitles.length) {
    for (const title of candidateTitles) {
      const nTitle = normalizeText(title);
      if (nTitle && normRaw.includes(nTitle)) {
        found.push(title);
      }
    }
    if (found.length) return [...new Set(found)];
  }

  // Fallback: strip common Persian filler phrases and split by separators
  const stripped = raw
    .replace(/از اینا|فقط|رو دیدم|را دیدم|دیدم|دیده‌ام|ندیدم|فیلم های|فیلم‌های/g, ' ')
    .trim();
  return stripped
    .split(/[,،;|/]+|\s+و\s+/)
    .map(x => x.trim())
    .filter(x => x.length >= 2);
}

/**
 * Parses a decimal rating in Persian or English (e.g. "۷٫۸", "7.8", "8")
 */
export function parseRating(input) {
  const n = Number(toLatinDigits(input).trim());
  if (!Number.isFinite(n) || n < 0 || n > 10) return null;
  return Math.round(n * 10) / 10;
}
