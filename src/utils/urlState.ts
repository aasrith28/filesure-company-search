import type { SortOption } from '../types/search.ts';

export const VALID_SORT_OPTIONS: ReadonlyArray<SortOption> = [
  'relevance',
  'name_asc',
  'name_desc',
  'incorporated_desc',
  'incorporated_asc',
  'capital_desc',
  'capital_asc',
];

const VALID_SORT_SET: ReadonlySet<string> = new Set(VALID_SORT_OPTIONS);

export interface UrlSearchState {
  readonly query: string;
  readonly stateFilter: string;
  readonly statusFilter: string;
  readonly sortBy: SortOption | null;
}

export function isValidSortOption(value: string): value is SortOption {
  return VALID_SORT_SET.has(value);
}

/**
 * Parses q, state, status, and sort from a URL query string.
 * Unknown or invalid values for state, status, and sort are ignored.
 */
export function parseUrlSearchState(
  search: string,
  availableStates: ReadonlyArray<string>,
  availableStatuses: ReadonlyArray<string>,
): UrlSearchState {
  const params = new URLSearchParams(search);
  const stateSet = new Set(availableStates);
  const statusSet = new Set(availableStatuses);

  const rawQuery = params.get('q') ?? '';
  const rawState = params.get('state') ?? '';
  const rawStatus = params.get('status') ?? '';
  const rawSort = params.get('sort') ?? '';

  return {
    query: rawQuery,
    stateFilter: stateSet.has(rawState) ? rawState : '',
    statusFilter: statusSet.has(rawStatus) ? rawStatus : '',
    sortBy: isValidSortOption(rawSort) ? rawSort : null,
  };
}

/**
 * Builds a URL query string (including leading `?` if non-empty)
 * preserving any unrelated query parameters already present.
 */
export function buildUrlSearchString(
  state: UrlSearchState,
  existingSearch = '',
): string {
  const params = new URLSearchParams(existingSearch);

  if (state.query.trim().length > 0) {
    params.set('q', state.query);
  } else {
    params.delete('q');
  }

  if (state.stateFilter) {
    params.set('state', state.stateFilter);
  } else {
    params.delete('state');
  }

  if (state.statusFilter) {
    params.set('status', state.statusFilter);
  } else {
    params.delete('status');
  }

  if (state.sortBy) {
    params.set('sort', state.sortBy);
  } else {
    params.delete('sort');
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}
