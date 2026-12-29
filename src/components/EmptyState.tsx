import { SearchX } from 'lucide-react';
import { MAX_FUZZY_QUERY_LENGTH } from '../utils/searchEngine.ts';

export interface EmptyStateProps {
  readonly query: string;
  readonly hasActiveFilters: boolean;
  readonly totalUnfilteredMatches: number;
  readonly isFuzzySkippedForLength: boolean;
  readonly onClearFilters: () => void;
  readonly onClearAll: () => void;
  readonly onTryQuery: (query: string) => void;
}

const SUGGESTIONS = [
  'Udayan Healthcare Limited',
  'Everline Foods Pvt Ltd',
  'Kaveria Trding',
  'RJ 1988 PLC',
];

export function EmptyState({
  query,
  hasActiveFilters,
  totalUnfilteredMatches,
  isFuzzySkippedForLength,
  onClearFilters,
  onClearAll,
  onTryQuery,
}: EmptyStateProps) {
  const truncatedQuery =
    query.trim().length > 80 ? `${query.trim().slice(0, 80)}…` : query.trim();

  const hiddenByFilters = hasActiveFilters && totalUnfilteredMatches > 0;

  return (
    <section
      aria-live="polite"
      className="rounded-xl border border-[#D3D7DE] bg-white px-6 py-10 text-center shadow-[0_1px_2px_rgba(43,45,49,0.04)]"
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F6F8] text-[#43474F]">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>

      <h2 className="mt-4 text-base font-semibold text-[#2B2D31]">
        {hiddenByFilters
          ? 'No companies match your active filters'
          : 'No matching companies found'}
      </h2>

      {isFuzzySkippedForLength && !hiddenByFilters ? (
        <p className="mx-auto mt-2 max-w-lg text-sm text-[#5F6570]">
          Similar-name matching was skipped because your query is longer than{' '}
          {MAX_FUZZY_QUERY_LENGTH} characters. Please shorten the query and try
          again.
        </p>
      ) : hiddenByFilters ? (
        <p className="mx-auto mt-2 max-w-lg text-sm text-[#5F6570]">
          {totalUnfilteredMatches}{' '}
          {totalUnfilteredMatches === 1 ? 'company matches' : 'companies match'}{' '}
          {query.trim() ? `"${truncatedQuery}"` : 'your search'}, but the
          selected state or status filter hid them.
        </p>
      ) : (
        <p className="mx-auto mt-2 max-w-lg text-sm text-[#5F6570]">
          We couldn&apos;t find any company for{' '}
          <span className="break-all font-medium text-[#2B2D31]">
            &ldquo;{truncatedQuery}&rdquo;
          </span>
          . Check the spelling, try a shorter name or former name, or search
          with at least 6 characters of a CIN.
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-lg bg-[#2B2D31] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1E2024]"
          >
            Clear filters
          </button>
        )}
        <button
          type="button"
          onClick={onClearAll}
          className="rounded-lg border border-[#D3D7DE] bg-white px-4 py-2 text-sm font-medium text-[#2B2D31] transition hover:bg-[#F5F6F8]"
        >
          Reset search
        </button>
      </div>

      {!hiddenByFilters && (
        <div className="mt-6 border-t border-[#E3E6EB] pt-5">
          <p className="text-xs font-medium text-[#5F6570]">
            Try one of these searches instead:
          </p>
          <div className="mt-2.5 flex flex-wrap justify-center gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onTryQuery(suggestion)}
                className="rounded-md border border-[#D3D7DE] bg-[#F5F6F8] px-3 py-1.5 text-xs font-medium text-[#2B2D31] transition hover:border-[#2B2D31]/40 hover:bg-white"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
