const LEGAL_ABBREVIATION_MAP: Readonly<Record<string, string>> = {
  pvt: 'private',
  ltd: 'limited',
  co: 'company',
};

/**
 * Normalizes general text for comparison:
 * - lowercases
 * - replaces common punctuation with spaces
 * - collapses repeated whitespace
 * - trims leading/trailing whitespace
 */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[().,&/'":;!?[\]{}\-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes company legal names by expanding common Indian corporate
 * abbreviations (e.g. "Pvt Ltd" -> "private limited") while keeping
 * the original display value untouched elsewhere.
 */
export function normalizeLegalName(value: string): string {
  const normalized = normalizeText(value);
  if (!normalized) {
    return '';
  }

  return normalized
    .split(' ')
    .map((token) => LEGAL_ABBREVIATION_MAP[token] ?? token)
    .join(' ');
}

/**
 * Strips trailing/shared legal boilerplate ("private", "limited") for fuzzy
 * matching so boilerplate words do not pollute Fuse.js results across the
 * entire dataset. Exact and partial matching still use normalizeLegalName.
 */
export function stripLegalSuffixes(normalizedLegalName: string): string {
  return normalizedLegalName
    .replace(/\b(private|limited)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes a CIN / company number query by removing all whitespace
 * and converting letters to uppercase.
 */
export function normalizeCin(value: string): string {
  return value.replace(/\s+/g, '').toUpperCase();
}

/**
 * Returns true only when a normalized CIN query looks like a genuine
 * alphanumeric CIN fragment (must contain at least one digit and only A-Z/0-9).
 * This guarantees ordinary letter-only company names can never trigger CIN matching.
 */
export function isPartialCinCandidate(
  normalizedCin: string,
  minLength = 6,
  maxLength = 21,
): boolean {
  return (
    normalizedCin.length >= minLength &&
    normalizedCin.length <= maxLength &&
    /^[A-Z0-9]+$/.test(normalizedCin) &&
    /\d/.test(normalizedCin)
  );
}
