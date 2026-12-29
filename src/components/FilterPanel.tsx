import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { SortOption } from '../types/search.ts';

export interface FilterPanelProps {
  readonly states: ReadonlyArray<string>;
  readonly statuses: ReadonlyArray<string>;
  readonly stateFilter: string;
  readonly statusFilter: string;
  readonly sortBy: SortOption;
  readonly hasActiveQuery: boolean;
  readonly hasActiveFilters: boolean;
  readonly onStateChange: (value: string) => void;
  readonly onStatusChange: (value: string) => void;
  readonly onSortChange: (value: SortOption) => void;
  readonly onClearFilters: () => void;
}

const SORT_LABELS: ReadonlyArray<{
  readonly value: SortOption;
  readonly label: string;
  readonly requiresQuery?: boolean;
}> = [
  { value: 'relevance', label: 'Relevance', requiresQuery: true },
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'name_desc', label: 'Name (Z–A)' },
  { value: 'incorporated_desc', label: 'Newest incorporated' },
  { value: 'incorporated_asc', label: 'Oldest incorporated' },
  { value: 'capital_desc', label: 'Capital (High–Low)' },
  { value: 'capital_asc', label: 'Capital (Low–High)' },
];

export function FilterPanel({
  states,
  statuses,
  stateFilter,
  statusFilter,
  sortBy,
  hasActiveQuery,
  hasActiveFilters,
  onStateChange,
  onStatusChange,
  onSortChange,
  onClearFilters,
}: FilterPanelProps) {
  const sortOptions = SORT_LABELS.filter(
    (option) => !option.requiresQuery || hasActiveQuery,
  );

  return (
    <section
      aria-label="Filters and sorting"
      className="rounded-xl border border-[#D3D7DE] bg-white p-3 shadow-[0_1px_2px_rgba(43,45,49,0.04)]"
    >
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3 md:items-end md:gap-3 lg:grid-cols-[auto_1fr_1fr_1fr]">
        <div className="hidden items-center gap-1.5 pb-2 text-xs font-semibold tracking-wide text-[#43474F] uppercase lg:flex">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Filters</span>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="filter-state"
            className="block text-xs font-medium text-[#43474F]"
          >
            State
          </label>
          <select
            id="filter-state"
            value={stateFilter}
            onChange={(event) => onStateChange(event.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-[#D3D7DE] bg-[#F5F6F8] px-3 py-2 text-sm text-[#2B2D31] transition hover:border-[#B6BCC6] focus:border-[#C8102E] focus:bg-white focus:outline-none md:min-h-0 md:py-1.5"
          >
            <option value="">All states</option>
            {states.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="filter-status"
            className="block text-xs font-medium text-[#43474F]"
          >
            Company status
          </label>
          <select
            id="filter-status"
            value={statusFilter}
            onChange={(event) => onStatusChange(event.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-[#D3D7DE] bg-[#F5F6F8] px-3 py-2 text-sm text-[#2B2D31] transition hover:border-[#B6BCC6] focus:border-[#C8102E] focus:bg-white focus:outline-none md:min-h-0 md:py-1.5"
          >
            <option value="">All statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="sort-by"
            className="block text-xs font-medium text-[#43474F]"
          >
            Sort by
          </label>
          <select
            id="sort-by"
            value={sortBy}
            onChange={(event) => onSortChange(event.target.value as SortOption)}
            className="min-h-[44px] w-full rounded-lg border border-[#D3D7DE] bg-[#F5F6F8] px-3 py-2 text-sm text-[#2B2D31] transition hover:border-[#B6BCC6] focus:border-[#C8102E] focus:bg-white focus:outline-none md:min-h-0 md:py-1.5"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="mt-2 flex justify-end border-t border-[#E3E6EB]/70 pt-1.5">
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex min-h-[44px] items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#C8102E] transition hover:bg-[#C8102E]/8 hover:text-[#A50D25] md:min-h-0 md:py-0.5"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Clear filters</span>
          </button>
        </div>
      )}
    </section>
  );
}
