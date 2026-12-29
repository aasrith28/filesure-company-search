import { describe, expect, it } from 'vitest';
import {
  buildUrlSearchString,
  isValidSortOption,
  parseUrlSearchState,
} from './urlState.ts';

const STATES = ['Delhi', 'Karnataka', 'Maharashtra'];
const STATUSES = ['Active', 'Strike Off'];

describe('urlState', () => {
  describe('isValidSortOption', () => {
    it('accepts known sort options', () => {
      expect(isValidSortOption('relevance')).toBe(true);
      expect(isValidSortOption('name_asc')).toBe(true);
      expect(isValidSortOption('name_desc')).toBe(true);
      expect(isValidSortOption('incorporated_desc')).toBe(true);
      expect(isValidSortOption('incorporated_asc')).toBe(true);
      expect(isValidSortOption('capital_desc')).toBe(true);
      expect(isValidSortOption('capital_asc')).toBe(true);
    });

    it('rejects unknown sort options', () => {
      expect(isValidSortOption('')).toBe(false);
      expect(isValidSortOption('random')).toBe(false);
      expect(isValidSortOption('NAME_ASC')).toBe(false);
    });
  });

  describe('parseUrlSearchState', () => {
    it('restores valid query, state, status, and sort from URL', () => {
      const parsed = parseUrlSearchState(
        '?q=Udayan+Healthcare&state=Maharashtra&status=Active&sort=capital_desc',
        STATES,
        STATUSES,
      );

      expect(parsed).toEqual({
        query: 'Udayan Healthcare',
        stateFilter: 'Maharashtra',
        statusFilter: 'Active',
        sortBy: 'capital_desc',
      });
    });

    it('ignores invalid state, status, and sort values', () => {
      const parsed = parseUrlSearchState(
        '?q=test&state=InvalidState&status=Closed&sort=invalid_sort',
        STATES,
        STATUSES,
      );

      expect(parsed).toEqual({
        query: 'test',
        stateFilter: '',
        statusFilter: '',
        sortBy: null,
      });
    });

    it('handles empty search string', () => {
      const parsed = parseUrlSearchState('', STATES, STATUSES);
      expect(parsed).toEqual({
        query: '',
        stateFilter: '',
        statusFilter: '',
        sortBy: null,
      });
    });
  });

  describe('buildUrlSearchString', () => {
    it('serializes active values and removes empty ones', () => {
      const result = buildUrlSearchString(
        {
          query: 'Everline',
          stateFilter: 'Karnataka',
          statusFilter: '',
          sortBy: 'name_desc',
        },
        '?status=Active&other=keep',
      );

      const params = new URLSearchParams(result);
      expect(params.get('q')).toBe('Everline');
      expect(params.get('state')).toBe('Karnataka');
      expect(params.has('status')).toBe(false);
      expect(params.get('sort')).toBe('name_desc');
      expect(params.get('other')).toBe('keep');
    });

    it('returns empty string when all params are cleared', () => {
      const result = buildUrlSearchString(
        {
          query: '   ',
          stateFilter: '',
          statusFilter: '',
          sortBy: null,
        },
        '?q=old&state=Delhi&status=Active&sort=capital_asc',
      );

      expect(result).toBe('');
    });
  });
});
