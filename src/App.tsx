import { useMemo, useState } from 'react';
import companiesRaw from './data/companies.json';
import type { Company } from './types/company.ts';
import {
  RESULTS_PER_PAGE,
  useCompanySearch,
} from './hooks/useCompanySearch.ts';
import { SearchBar } from './components/SearchBar.tsx';
import { FilterPanel } from './components/FilterPanel.tsx';
import { SearchResults } from './components/SearchResults.tsx';
import { EmptyState } from './components/EmptyState.tsx';
import { CompareDrawer } from './components/CompareDrawer.tsx';
import { getInlineAutofill } from './utils/autofill.ts';

const companies = companiesRaw as Company[];

const EXAMPLE_QUERIES = [
  { label: 'Udayan Healthcare Limited', value: 'Udayan Healthcare Limited' },
  { label: 'Everline Foods Pvt Ltd', value: 'Everline Foods Pvt Ltd' },
  { label: 'Kaveria Trding', value: 'Kaveria Trding' },
  { label: 'RJ 1988 PLC', value: 'RJ 1988 PLC' },
  {
    label: 'Manthan Logistics Private Limited',
    value: 'Manthan Logistics Private Limited',
  },
];

export function App() {
  const {
    query,
    stateFilter,
    statusFilter,
    sortBy,
    hasActiveQuery,
    hasActiveFilters,
    currentPage,
    availableStates,
    availableStatuses,
    paginatedPrimaryResults,
    similarResults,
    totalPages,
    mainCount,
    similarCount,
    showingOnlySimilar,
    totalUnfilteredMatches,
    isFuzzySkippedForLength,
    duplicateGroupsByName,
    setQuery,
    setStateFilter,
    setStatusFilter,
    setSortBy,
    setCurrentPage,
    clearFilters,
    clearAll,
  } = useCompanySearch(companies);

  const [comparingName, setComparingName] = useState<string | null>(null);

  const comparingCompanies = useMemo(() => {
    if (!comparingName) {
      return [];
    }
    return duplicateGroupsByName.get(comparingName) ?? [];
  }, [comparingName, duplicateGroupsByName]);

  const hasResults = mainCount > 0 || similarCount > 0;
  const resultsKey = `${query}|${stateFilter}|${statusFilter}`;
  const autofillSuggestion = useMemo(
    () =>
      hasActiveQuery
        ? getInlineAutofill(query, paginatedPrimaryResults[0])
        : null,
    [hasActiveQuery, query, paginatedPrimaryResults],
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#E6E8EC] text-[#2B2D31]">
      <header className="border-b border-[#D3D7DE] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2B2D31] text-white"
              aria-hidden="true"
            >
              <span className="text-base font-bold tracking-tight">F</span>
              <span className="ml-0.5 h-2 w-2 rounded-full bg-[#C8102E]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-[#2B2D31]">
                  FileSure
                </span>
                <span className="hidden rounded border border-[#D3D7DE] bg-[#F5F6F8] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#43474F] uppercase sm:inline-block">
                  Company Search
                </span>
              </div>
              <p className="text-xs text-[#5F6570]">
                Search registered, former, and duplicate company records
              </p>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-xs font-semibold whitespace-nowrap text-[#2B2D31] tabular-nums">
              {companies.length} companies
            </p>
            <p className="hidden text-[11px] whitespace-nowrap text-[#5F6570] sm:block">
              {availableStates.length} states · {availableStatuses.length}{' '}
              statuses
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-4 sm:px-6 sm:py-5">
        <div className="space-y-3 sm:space-y-3.5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#2B2D31] sm:text-3xl">
              Find any Indian company record
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#43474F]">
              Look up companies by current legal name, former name, full or
              partial CIN (6+ characters), or approximate spelling. Duplicate
              names are always shown as independent records.
            </p>
          </div>

          <SearchBar
            value={query}
            onChange={setQuery}
            onClear={() => setQuery('')}
            autofillSuggestion={autofillSuggestion}
            isFuzzySkippedForLength={isFuzzySkippedForLength}
            exampleQueries={EXAMPLE_QUERIES}
          />

          <FilterPanel
            states={availableStates}
            statuses={availableStatuses}
            stateFilter={stateFilter}
            statusFilter={statusFilter}
            sortBy={sortBy}
            hasActiveQuery={hasActiveQuery}
            hasActiveFilters={hasActiveFilters}
            onStateChange={setStateFilter}
            onStatusChange={setStatusFilter}
            onSortChange={setSortBy}
            onClearFilters={clearFilters}
          />

          <div
            aria-live="polite"
            className="flex flex-wrap items-baseline justify-between gap-2 pt-1"
          >
            <p className="text-sm text-[#43474F] tabular-nums">
              {!hasResults ? (
                <span>0 results</span>
              ) : showingOnlySimilar ? (
                <>
                  <span className="font-semibold text-[#2B2D31]">
                    {mainCount}
                  </span>{' '}
                  similar {mainCount === 1 ? 'match' : 'matches'}
                </>
              ) : (
                <>
                  <span className="font-semibold text-[#2B2D31]">
                    {mainCount}
                  </span>{' '}
                  {mainCount === 1 ? 'result' : 'results'}
                  {similarCount > 0 && (
                    <span className="text-[#5F6570]">
                      {' '}
                      (+{similarCount} similar{' '}
                      {similarCount === 1 ? 'name' : 'names'} below)
                    </span>
                  )}
                </>
              )}
              {hasActiveFilters && (
                <span className="ml-2 text-xs text-[#5F6570]">
                  · Filtered
                </span>
              )}
            </p>

            {hasActiveQuery && hasResults && (
              <p className="text-xs text-[#5F6570]">
                Sorted by{' '}
                <span className="font-medium text-[#2B2D31]">
                  {sortBy === 'relevance'
                    ? 'relevance'
                    : sortBy === 'name_asc'
                      ? 'name (A–Z)'
                      : sortBy === 'name_desc'
                        ? 'name (Z–A)'
                        : sortBy === 'incorporated_desc'
                          ? 'newest incorporated'
                          : sortBy === 'incorporated_asc'
                            ? 'oldest incorporated'
                            : sortBy === 'capital_desc'
                              ? 'capital (high–low)'
                              : 'capital (low–high)'}
                </span>
              </p>
            )}
          </div>

          {!hasResults ? (
            <EmptyState
              query={query}
              hasActiveFilters={hasActiveFilters}
              totalUnfilteredMatches={totalUnfilteredMatches}
              isFuzzySkippedForLength={isFuzzySkippedForLength}
              onClearFilters={clearFilters}
              onClearAll={clearAll}
              onTryQuery={setQuery}
            />
          ) : (
            <SearchResults
              key={resultsKey}
              query={query}
              paginatedPrimaryResults={paginatedPrimaryResults}
              similarResults={similarResults}
              showingOnlySimilar={showingOnlySimilar}
              hasActiveQuery={hasActiveQuery}
              currentPage={currentPage}
              totalPages={totalPages}
              mainCount={mainCount}
              pageSize={RESULTS_PER_PAGE}
              duplicateGroupsByName={duplicateGroupsByName}
              onPageChange={setCurrentPage}
              onCompareDuplicates={setComparingName}
            />
          )}
        </div>
      </main>

      <footer className="mt-10 border-t border-[#D3D7DE] bg-white/80">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-4 text-xs text-[#5F6570] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            FileSure Company Search · Built on a fictional dataset of 600 Indian
            company records for demonstration.
          </p>
          <p>Press / to focus search · Esc to clear</p>
        </div>
      </footer>

      <CompareDrawer
        companyName={comparingName}
        companies={comparingCompanies}
        onClose={() => setComparingName(null)}
      />
    </div>
  );
}

export default App;
