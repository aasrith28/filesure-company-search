import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Company } from '../types/company.ts';
import type { SearchResult, SortOption } from '../types/search.ts';
import { getUniqueStates, getUniqueStatuses } from '../utils/dataValidation.ts';
import { createCompanySearchEngine } from '../utils/searchEngine.ts';
import {
  buildUrlSearchString,
  parseUrlSearchState,
} from '../utils/urlState.ts';

export const RESULTS_PER_PAGE = 20;

export interface UseCompanySearchResult {
  readonly query: string;
  readonly stateFilter: string;
  readonly statusFilter: string;
  readonly sortBy: SortOption;
  readonly effectiveSortBy: SortOption;
  readonly hasActiveQuery: boolean;
  readonly hasActiveFilters: boolean;
  readonly currentPage: number;
  readonly availableStates: ReadonlyArray<string>;
  readonly availableStatuses: ReadonlyArray<string>;
  readonly primaryResults: ReadonlyArray<SearchResult>;
  readonly similarResults: ReadonlyArray<SearchResult>;
  readonly paginatedPrimaryResults: ReadonlyArray<SearchResult>;
  readonly totalPages: number;
  readonly mainCount: number;
  readonly similarCount: number;
  readonly showingOnlySimilar: boolean;
  readonly totalUnfilteredMatches: number;
  readonly isFuzzySkippedForLength: boolean;
  readonly duplicateGroupsByName: ReadonlyMap<string, ReadonlyArray<Company>>;
  readonly setQuery: (value: string) => void;
  readonly setStateFilter: (value: string) => void;
  readonly setStatusFilter: (value: string) => void;
  readonly setSortBy: (value: SortOption) => void;
  readonly setCurrentPage: (page: number) => void;
  readonly clearFilters: () => void;
  readonly clearAll: () => void;
}

export function useCompanySearch(
  companies: ReadonlyArray<Company>,
): UseCompanySearchResult {
  const availableStates = useMemo(
    () => getUniqueStates(companies),
    [companies],
  );

  const availableStatuses = useMemo(
    () => getUniqueStatuses(companies),
    [companies],
  );

  const initialUrlState = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parseUrlSearchState(
            window.location.search,
            availableStates,
            availableStatuses,
          )
        : { query: '', stateFilter: '', statusFilter: '', sortBy: null },
    [availableStates, availableStatuses],
  );

  const [query, setQueryState] = useState(initialUrlState.query);
  const [stateFilter, setStateFilterState] = useState(
    initialUrlState.stateFilter,
  );
  const [statusFilter, setStatusFilterState] = useState(
    initialUrlState.statusFilter,
  );
  const [manualSort, setManualSort] = useState<SortOption | null>(
    initialUrlState.sortBy,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const isPopStateRef = useRef(false);

  const engine = useMemo(
    () => createCompanySearchEngine(companies),
    [companies],
  );

  // Restore state when navigating back/forward.
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    function handlePopState() {
      const next = parseUrlSearchState(
        window.location.search,
        availableStates,
        availableStatuses,
      );
      isPopStateRef.current = true;
      setQueryState(next.query);
      setStateFilterState(next.stateFilter);
      setStatusFilterState(next.statusFilter);
      setManualSort(next.sortBy);
      setCurrentPage(1);
    }

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [availableStates, availableStatuses]);

  // Keep query, state, status, and sort reflected in the URL.
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    if (isPopStateRef.current) {
      isPopStateRef.current = false;
      return;
    }

    const nextSearch = buildUrlSearchString(
      {
        query,
        stateFilter,
        statusFilter,
        sortBy: manualSort,
      },
      window.location.search,
    );

    if (nextSearch !== window.location.search) {
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
      const prevParams = new URLSearchParams(window.location.search);
      const prevState = prevParams.get('state') ?? '';
      const prevStatus = prevParams.get('status') ?? '';
      const prevSort = prevParams.get('sort') ?? '';
      const onlyQueryEdited =
        prevState === stateFilter &&
        prevStatus === statusFilter &&
        prevSort === (manualSort ?? '') &&
        (prevParams.get('q') ?? '').trim().length > 0 &&
        query.trim().length > 0;

      if (onlyQueryEdited) {
        window.history.replaceState(null, '', nextUrl);
      } else {
        window.history.pushState(null, '', nextUrl);
      }
    }
  }, [query, stateFilter, statusFilter, manualSort]);

  // Only group exact duplicate current names (never near-twins).
  const duplicateGroupsByName = useMemo(() => {
    const groups = new Map<string, Company[]>();
    for (const company of companies) {
      const existing = groups.get(company.name);
      if (existing) {
        existing.push(company);
      } else {
        groups.set(company.name, [company]);
      }
    }

    const duplicatesOnly = new Map<string, ReadonlyArray<Company>>();
    for (const [name, members] of groups.entries()) {
      if (members.length > 1) {
        duplicatesOnly.set(
          name,
          [...members].sort((a, b) =>
            a.company_number.localeCompare(b.company_number),
          ),
        );
      }
    }
    return duplicatesOnly;
  }, [companies]);

  const hasActiveQuery = query.trim().length > 0;
  const hasActiveFilters = stateFilter !== '' || statusFilter !== '';

  // Default to relevance when a search query is active, and A-Z when browsing.
  const effectiveSortBy: SortOption = useMemo(() => {
    if (manualSort) {
      if (!hasActiveQuery && manualSort === 'relevance') {
        return 'name_asc';
      }
      return manualSort;
    }
    return hasActiveQuery ? 'relevance' : 'name_asc';
  }, [hasActiveQuery, manualSort]);

  const response = useMemo(
    () =>
      engine.search(query, {
        state: stateFilter || undefined,
        status: statusFilter || undefined,
        sortBy: effectiveSortBy,
      }),
    [engine, query, stateFilter, statusFilter, effectiveSortBy],
  );

  const { primaryResults, similarResults, showingOnlySimilar } = useMemo(() => {
    if (!hasActiveQuery) {
      return {
        primaryResults: response.results,
        similarResults: [] as ReadonlyArray<SearchResult>,
        showingOnlySimilar: false,
      };
    }

    const strongMatches = response.results.filter((item) => item.tier < 7);
    const fuzzyMatches = response.results.filter((item) => item.tier === 7);

    // When only fuzzy matches exist, surface them directly as similar matches.
    if (strongMatches.length === 0 && fuzzyMatches.length > 0) {
      return {
        primaryResults: fuzzyMatches,
        similarResults: [] as ReadonlyArray<SearchResult>,
        showingOnlySimilar: true,
      };
    }

    return {
      primaryResults: strongMatches,
      similarResults: fuzzyMatches,
      showingOnlySimilar: false,
    };
  }, [hasActiveQuery, response.results]);

  const totalPages = Math.max(
    1,
    Math.ceil(primaryResults.length / RESULTS_PER_PAGE),
  );
  const safePage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedPrimaryResults = useMemo(() => {
    const start = (safePage - 1) * RESULTS_PER_PAGE;
    return primaryResults.slice(start, start + RESULTS_PER_PAGE);
  }, [primaryResults, safePage]);

  const setQuery = useCallback((value: string) => {
    setQueryState(value);
    setCurrentPage(1);
    // Reset to relevance when user enters a new query.
    if (value.trim().length > 0) {
      setManualSort(null);
    }
  }, []);

  const setStateFilter = useCallback((value: string) => {
    setStateFilterState(value);
    setCurrentPage(1);
  }, []);

  const setStatusFilter = useCallback((value: string) => {
    setStatusFilterState(value);
    setCurrentPage(1);
  }, []);

  const setSortBy = useCallback((value: SortOption) => {
    setManualSort(value);
    setCurrentPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setStateFilterState('');
    setStatusFilterState('');
    setCurrentPage(1);
  }, []);

  const clearAll = useCallback(() => {
    setQueryState('');
    setStateFilterState('');
    setStatusFilterState('');
    setManualSort(null);
    setCurrentPage(1);
  }, []);

  return {
    query,
    stateFilter,
    statusFilter,
    sortBy: effectiveSortBy,
    effectiveSortBy,
    hasActiveQuery,
    hasActiveFilters,
    currentPage: safePage,
    availableStates,
    availableStatuses,
    primaryResults,
    similarResults,
    paginatedPrimaryResults,
    totalPages,
    mainCount: primaryResults.length,
    similarCount: similarResults.length,
    showingOnlySimilar,
    totalUnfilteredMatches: response.totalUnfilteredMatches,
    isFuzzySkippedForLength: response.isFuzzySkippedForLength,
    duplicateGroupsByName,
    setQuery,
    setStateFilter,
    setStatusFilter,
    setSortBy,
    setCurrentPage,
    clearFilters,
    clearAll,
  };
}
