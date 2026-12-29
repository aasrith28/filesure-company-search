import type { SearchResult } from '../types/search.ts';

/**
 * Returns the full current company name to show as inline autofill
 * when `typedValue` is a strict case-insensitive prefix of the top
 * result's current name, excluding fuzzy, former-name, CIN, and browse matches.
 */
export function getInlineAutofill(
  typedValue: string,
  topResult: SearchResult | undefined,
): string | null {
  if (!topResult || typedValue.length === 0) {
    return null;
  }

  if (
    topResult.matchType !== 'current_exact' &&
    topResult.matchType !== 'current_partial'
  ) {
    return null;
  }

  const candidate = topResult.company.name;
  if (candidate.length <= typedValue.length) {
    return null;
  }

  if (candidate.toLowerCase().startsWith(typedValue.toLowerCase())) {
    return candidate;
  }

  return null;
}
