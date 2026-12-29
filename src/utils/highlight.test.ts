import { describe, expect, it } from 'vitest';
import { getHighlightSegments } from './highlight.ts';

describe('getHighlightSegments', () => {
  it('highlights exact and partial current name matches case-insensitively', () => {
    expect(
      getHighlightSegments(
        'Udayan Healthcare Limited',
        'healthcare',
        'current_partial',
        'name',
      ),
    ).toEqual([
      { text: 'Udayan ', highlighted: false },
      { text: 'Healthcare', highlighted: true },
      { text: ' Limited', highlighted: false },
    ]);

    expect(
      getHighlightSegments(
        'Udayan Healthcare Limited',
        'Udayan Healthcare Limited',
        'current_exact',
        'name',
      ),
    ).toEqual([{ text: 'Udayan Healthcare Limited', highlighted: true }]);
  });

  it('highlights exact and partial former name matches only on old_name', () => {
    expect(
      getHighlightSegments(
        'Everline Foods Pvt Ltd',
        'Everline',
        'former_partial',
        'old_name',
      ),
    ).toEqual([
      { text: 'Everline', highlighted: true },
      { text: ' Foods Pvt Ltd', highlighted: false },
    ]);

    expect(
      getHighlightSegments(
        'New Name Pvt Ltd',
        'Everline',
        'former_partial',
        'name',
      ),
    ).toEqual([{ text: 'New Name Pvt Ltd', highlighted: false }]);
  });

  it('highlights exact and partial CIN matches only on cin', () => {
    expect(
      getHighlightSegments(
        'U74999RJ1988PLC001234',
        'RJ1988',
        'cin_partial',
        'cin',
      ),
    ).toEqual([
      { text: 'U74999', highlighted: false },
      { text: 'RJ1988', highlighted: true },
      { text: 'PLC001234', highlighted: false },
    ]);
  });

  it('does not highlight fuzzy or browse matches', () => {
    expect(
      getHighlightSegments(
        'Kaveri Trading',
        'Kaveria Trding',
        'fuzzy_current',
        'name',
      ),
    ).toEqual([{ text: 'Kaveri Trading', highlighted: false }]);

    expect(
      getHighlightSegments(
        'Everline Foods',
        'Everlin',
        'fuzzy_former',
        'old_name',
      ),
    ).toEqual([{ text: 'Everline Foods', highlighted: false }]);

    expect(
      getHighlightSegments('Udayan Healthcare', 'Udayan', 'browse', 'name'),
    ).toEqual([{ text: 'Udayan Healthcare', highlighted: false }]);
  });
});
