import Fuse from 'fuse.js';
import type { Company } from '../types/company.ts';
import type {
  RankingTier,
  SearchMatchType,
  SearchOptions,
  SearchResponse,
  SearchResult,
  SortOption,
} from '../types/search.ts';
import {
  isPartialCinCandidate,
  normalizeCin,
  normalizeLegalName,
  stripLegalSuffixes,
} from './normalize.ts';

export const MIN_PARTIAL_CIN_LENGTH = 6;
export const MAX_CIN_LENGTH = 21;
export const MAX_FUZZY_QUERY_LENGTH = 120;
export const FUZZY_THRESHOLD = 0.3;

export const MATCH_LABELS: Readonly<Record<SearchMatchType, string>> = {
  browse: 'All records',
  cin_exact: 'Exact CIN match',
  cin_partial: 'Partial CIN match',
  current_exact: 'Current name match',
  former_exact: 'Former name match',
  current_partial: 'Current name match',
  former_partial: 'Former name match',
  fuzzy_current: 'Similar name match',
  fuzzy_former: 'Similar former name match',
};

interface IndexedCompany {
  readonly company: Company;
  readonly cinUpper: string;
  readonly nameNorm: string;
  readonly nameFuzzyKey: string;
  readonly nameTokens: ReadonlyArray<string>;
  readonly oldNameNorm: string | null;
  readonly oldNameFuzzyKey: string | null;
  readonly oldNameTokens: ReadonlyArray<string>;
}

interface TierAssignment {
  readonly tier: RankingTier;
  readonly matchType: SearchMatchType;
  readonly matchedValue: string;
}

function isPartialTokenMatch(
  targetNorm: string,
  targetTokens: ReadonlyArray<string>,
  queryNorm: string,
  queryTokens: ReadonlyArray<string>,
): boolean {
  if (targetNorm.includes(queryNorm)) {
    return true;
  }

  if (queryTokens.length >= 2) {
    return queryTokens.every((qToken) =>
      targetTokens.some((tToken) => tToken.startsWith(qToken)),
    );
  }

  return false;
}

function compareBySortOption(
  a: SearchResult,
  b: SearchResult,
  sortBy: SortOption,
): number {
  switch (sortBy) {
    case 'relevance':
      if (a.tier !== b.tier) {
        return a.tier - b.tier;
      }
      if (a.score !== b.score) {
        return a.score - b.score;
      }
      return (
        a.company.name.localeCompare(b.company.name) ||
        a.company.company_number.localeCompare(b.company.company_number)
      );
    case 'name_asc':
      return (
        a.company.name.localeCompare(b.company.name) ||
        a.company.company_number.localeCompare(b.company.company_number)
      );
    case 'name_desc':
      return (
        b.company.name.localeCompare(a.company.name) ||
        a.company.company_number.localeCompare(b.company.company_number)
      );
    case 'incorporated_desc':
      return (
        b.company.incorporated.localeCompare(a.company.incorporated) ||
        a.company.name.localeCompare(b.company.name)
      );
    case 'incorporated_asc':
      return (
        a.company.incorporated.localeCompare(b.company.incorporated) ||
        a.company.name.localeCompare(b.company.name)
      );
    case 'capital_desc':
      return (
        b.company.paid_up_capital_inr - a.company.paid_up_capital_inr ||
        a.company.name.localeCompare(b.company.name)
      );
    case 'capital_asc':
      return (
        a.company.paid_up_capital_inr - b.company.paid_up_capital_inr ||
        a.company.name.localeCompare(b.company.name)
      );
  }
}

export interface CompanySearchEngine {
  readonly search: (query: string, options?: SearchOptions) => SearchResponse;
}

/**
 * Builds an in-memory search engine for the supplied company dataset.
 *
 * Design notes:
 * - Custom deterministic ranking assigns each company to a tier (1–7).
 * - Fuse.js is strictly excluded from CIN matching (exact & partial CIN use
 *   whitespace-stripped, case-insensitive string matching only).
 * - Separate Fuse.js instances index current names and former names so match
 *   attribution is exact and cross-field scoring cannot distort priority.
 * - Fuse.js score is used only to order results inside a tier.
 */
export function createCompanySearchEngine(
  companies: ReadonlyArray<Company>,
): CompanySearchEngine {
  const indexed: IndexedCompany[] = companies.map((company) => {
    const nameNorm = normalizeLegalName(company.name);
    const oldNameNorm = company.old_name
      ? normalizeLegalName(company.old_name)
      : null;

    return {
      company,
      cinUpper: normalizeCin(company.company_number),
      nameNorm,
      nameFuzzyKey: stripLegalSuffixes(nameNorm),
      nameTokens: nameNorm ? nameNorm.split(' ') : [],
      oldNameNorm,
      oldNameFuzzyKey: oldNameNorm ? stripLegalSuffixes(oldNameNorm) : null,
      oldNameTokens: oldNameNorm ? oldNameNorm.split(' ') : [],
    };
  });

  const nameFuse = new Fuse(indexed, {
    keys: ['nameFuzzyKey'],
    includeScore: true,
    ignoreLocation: true,
    minMatchCharLength: 2,
    threshold: FUZZY_THRESHOLD,
    shouldSort: false,
  });

  const oldNameIndexed = indexed.filter((item) => item.oldNameFuzzyKey !== null);
  const oldNameFuse = new Fuse(oldNameIndexed, {
    keys: ['oldNameFuzzyKey'],
    includeScore: true,
    ignoreLocation: true,
    minMatchCharLength: 2,
    threshold: FUZZY_THRESHOLD,
    shouldSort: false,
  });

  function applyFilters(
    results: ReadonlyArray<SearchResult>,
    state?: string,
    status?: string,
  ): SearchResult[] {
    const stateFilter = state?.trim() ?? '';
    const statusFilter = status?.trim() ?? '';
    if (!stateFilter && !statusFilter) {
      return [...results];
    }

    return results.filter((entry) => {
      if (stateFilter && entry.company.state !== stateFilter) {
        return false;
      }
      if (statusFilter && entry.company.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }

  function search(query: string, options: SearchOptions = {}): SearchResponse {
    const cinQuery = normalizeCin(query);
    const normalizedQuery = normalizeLegalName(query);
    const hasQuery = cinQuery.length > 0 || normalizedQuery.length > 0;
    const requestedSort = options.sortBy;

    // Empty query: browse all records (default A-Z unless user chooses a sort).
    if (!hasQuery) {
      const browseResults: SearchResult[] = indexed.map((item) => ({
        company: item.company,
        tier: 0,
        matchType: 'browse',
        matchLabel: MATCH_LABELS.browse,
        matchedValue: null,
        score: 0,
      }));

      const filtered = applyFilters(
        browseResults,
        options.state,
        options.status,
      );
      const sortOrder: SortOption =
        requestedSort && requestedSort !== 'relevance'
          ? requestedSort
          : 'name_asc';

      filtered.sort((a, b) => compareBySortOption(a, b, sortOrder));

      return {
        query,
        normalizedQuery: '',
        results: filtered,
        totalUnfilteredMatches: browseResults.length,
        isFuzzySkippedForLength: false,
      };
    }

    const queryTokens = normalizedQuery ? normalizedQuery.split(' ') : [];
    const allowPartialCin = isPartialCinCandidate(
      cinQuery,
      MIN_PARTIAL_CIN_LENGTH,
      MAX_CIN_LENGTH,
    );
    const isFuzzySkippedForLength =
      normalizedQuery.length > MAX_FUZZY_QUERY_LENGTH;

    const assigned = new Map<string, TierAssignment>();

    // Tiers 1–6: deterministic exact and partial matching.
    for (const item of indexed) {
      const cin = item.company.company_number;

      // Tier 1: Exact CIN match (spaces ignored, case-insensitive, no fuzzy)
      if (cinQuery.length > 0 && item.cinUpper === cinQuery) {
        assigned.set(cin, {
          tier: 1,
          matchType: 'cin_exact',
          matchedValue: item.company.company_number,
        });
        continue;
      }

      // Tier 2: Partial CIN match (substring, >= 6 chars, alphanumeric with digit, no fuzzy)
      if (allowPartialCin && item.cinUpper.includes(cinQuery)) {
        assigned.set(cin, {
          tier: 2,
          matchType: 'cin_partial',
          matchedValue: item.company.company_number,
        });
        continue;
      }

      if (!normalizedQuery) {
        continue;
      }

      // Tier 3: Exact current company-name match
      if (item.nameNorm === normalizedQuery) {
        assigned.set(cin, {
          tier: 3,
          matchType: 'current_exact',
          matchedValue: item.company.name,
        });
        continue;
      }

      // Tier 4: Exact former company-name match
      if (
        item.oldNameNorm !== null &&
        item.company.old_name !== null &&
        item.oldNameNorm === normalizedQuery
      ) {
        assigned.set(cin, {
          tier: 4,
          matchType: 'former_exact',
          matchedValue: item.company.old_name,
        });
        continue;
      }

      // Tier 5: Partial current company-name match
      if (
        isPartialTokenMatch(
          item.nameNorm,
          item.nameTokens,
          normalizedQuery,
          queryTokens,
        )
      ) {
        assigned.set(cin, {
          tier: 5,
          matchType: 'current_partial',
          matchedValue: item.company.name,
        });
        continue;
      }

      // Tier 6: Partial former company-name match
      if (
        item.oldNameNorm !== null &&
        item.company.old_name !== null &&
        isPartialTokenMatch(
          item.oldNameNorm,
          item.oldNameTokens,
          normalizedQuery,
          queryTokens,
        )
      ) {
        assigned.set(cin, {
          tier: 6,
          matchType: 'former_partial',
          matchedValue: item.company.old_name,
        });
      }
    }

    // Build Fuse score lookups (only when query length is safe for fuzzy search).
    // Strip legal boilerplate ("private", "limited") for fuzzy search only so
    // shared suffixes never flood results with unrelated companies.
    const fuzzyQuery = stripLegalSuffixes(normalizedQuery);
    const nameFuseScores = new Map<string, number>();
    const oldNameFuseScores = new Map<string, number>();

    if (fuzzyQuery && !isFuzzySkippedForLength) {
      for (const hit of nameFuse.search(fuzzyQuery)) {
        const cin = hit.item.company.company_number;
        nameFuseScores.set(cin, hit.score ?? 1);
      }
      for (const hit of oldNameFuse.search(fuzzyQuery)) {
        const cin = hit.item.company.company_number;
        oldNameFuseScores.set(cin, hit.score ?? 1);
      }

      // Tier 7: Fuzzy matches (name and former name only — never CIN).
      for (const item of indexed) {
        const cin = item.company.company_number;
        if (assigned.has(cin)) {
          continue;
        }

        const nameScore = nameFuseScores.get(cin);
        const oldScore = oldNameFuseScores.get(cin);

        if (nameScore !== undefined && oldScore !== undefined) {
          if (nameScore <= oldScore) {
            assigned.set(cin, {
              tier: 7,
              matchType: 'fuzzy_current',
              matchedValue: item.company.name,
            });
          } else if (item.company.old_name !== null) {
            assigned.set(cin, {
              tier: 7,
              matchType: 'fuzzy_former',
              matchedValue: item.company.old_name,
            });
          }
        } else if (nameScore !== undefined) {
          assigned.set(cin, {
            tier: 7,
            matchType: 'fuzzy_current',
            matchedValue: item.company.name,
          });
        } else if (oldScore !== undefined && item.company.old_name !== null) {
          assigned.set(cin, {
            tier: 7,
            matchType: 'fuzzy_former',
            matchedValue: item.company.old_name,
          });
        }
      }
    }

    const byCin = new Map<string, Company>(
      companies.map((company) => [company.company_number, company]),
    );

    const unfilteredResults: SearchResult[] = [];
    for (const [cin, assignment] of assigned.entries()) {
      const company = byCin.get(cin);
      if (!company) {
        continue;
      }

      let score = 0;
      if (assignment.tier === 1 || assignment.tier === 2) {
        score = assignment.tier === 1 ? 0 : 1 - cinQuery.length / cin.length;
      } else if (assignment.tier === 3 || assignment.tier === 4) {
        score = 0;
      } else if (assignment.tier === 5) {
        score = nameFuseScores.get(cin) ?? 1;
      } else if (assignment.tier === 6) {
        score = oldNameFuseScores.get(cin) ?? 1;
      } else if (assignment.matchType === 'fuzzy_current') {
        score = nameFuseScores.get(cin) ?? 1;
      } else {
        score = oldNameFuseScores.get(cin) ?? 1;
      }

      unfilteredResults.push({
        company,
        tier: assignment.tier,
        matchType: assignment.matchType,
        matchLabel: MATCH_LABELS[assignment.matchType],
        matchedValue: assignment.matchedValue,
        score,
      });
    }

    const filtered = applyFilters(
      unfilteredResults,
      options.state,
      options.status,
    );
    const sortOrder: SortOption = requestedSort ?? 'relevance';
    filtered.sort((a, b) => compareBySortOption(a, b, sortOrder));

    return {
      query,
      normalizedQuery,
      results: filtered,
      totalUnfilteredMatches: unfilteredResults.length,
      isFuzzySkippedForLength,
    };
  }

  return { search };
}
