import type { Company } from './company.ts';

export type SearchMatchType =
  | 'browse'
  | 'cin_exact'
  | 'cin_partial'
  | 'current_exact'
  | 'former_exact'
  | 'current_partial'
  | 'former_partial'
  | 'fuzzy_current'
  | 'fuzzy_former';

/**
 * Explicit ranking tiers (lower number = higher priority):
 * 1: Exact CIN match
 * 2: Partial CIN match (substring, >= 6 chars, no fuzzy)
 * 3: Exact current company-name match
 * 4: Exact former company-name match
 * 5: Partial current company-name match
 * 6: Partial former company-name match
 * 7: Fuzzy name / former-name match
 */
export type RankingTier = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type SortOption =
  | 'relevance'
  | 'name_asc'
  | 'name_desc'
  | 'incorporated_desc'
  | 'incorporated_asc'
  | 'capital_desc'
  | 'capital_asc';

export interface SearchResult {
  readonly company: Company;
  readonly tier: RankingTier;
  readonly matchType: SearchMatchType;
  readonly matchLabel: string;
  readonly matchedValue: string | null;
  readonly score: number;
}

export interface SearchFilters {
  readonly state?: string;
  readonly status?: string;
}

export interface SearchOptions extends SearchFilters {
  readonly sortBy?: SortOption;
}

export interface SearchResponse {
  readonly query: string;
  readonly normalizedQuery: string;
  readonly results: ReadonlyArray<SearchResult>;
  readonly totalUnfilteredMatches: number;
  readonly isFuzzySkippedForLength: boolean;
}
