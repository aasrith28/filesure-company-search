import type { SearchMatchType } from '../types/search.ts';

export type HighlightField = 'name' | 'old_name' | 'cin';

export interface HighlightSegment {
  readonly text: string;
  readonly highlighted: boolean;
}

const HIGHLIGHTABLE_BY_FIELD: Record<
  HighlightField,
  ReadonlySet<SearchMatchType>
> = {
  name: new Set(['current_exact', 'current_partial']),
  old_name: new Set(['former_exact', 'former_partial']),
  cin: new Set(['cin_exact', 'cin_partial']),
};

/**
 * Splits `text` into segments indicating which parts match `query`
 * for exact and partial matches on the matching field only.
 * Fuzzy and browse matches are never highlighted.
 */
export function getHighlightSegments(
  text: string,
  query: string,
  matchType: SearchMatchType,
  field: HighlightField,
): ReadonlyArray<HighlightSegment> {
  const trimmed = query.trim();
  if (!text || !trimmed || !HIGHLIGHTABLE_BY_FIELD[field].has(matchType)) {
    return [{ text, highlighted: false }];
  }

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const matchIndex = lowerText.indexOf(lowerQuery);

  if (matchIndex === -1) {
    return [{ text, highlighted: false }];
  }

  const segments: HighlightSegment[] = [];
  if (matchIndex > 0) {
    segments.push({ text: text.slice(0, matchIndex), highlighted: false });
  }
  segments.push({
    text: text.slice(matchIndex, matchIndex + trimmed.length),
    highlighted: true,
  });
  if (matchIndex + trimmed.length < text.length) {
    segments.push({
      text: text.slice(matchIndex + trimmed.length),
      highlighted: false,
    });
  }

  return segments;
}
