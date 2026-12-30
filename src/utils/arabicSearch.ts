/**
 * Normalizes Arabic text for forgiving search matching (hamza variants,
 * taa marbuta, alif maqsura, tatweel, and diacritics).
 */
export function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .trim();
}

export function matchesArabicQuery(haystack: string, rawQuery: string): boolean {
  const q = normalizeArabic(rawQuery);
  if (!q) return true;
  return normalizeArabic(haystack).includes(q);
}
