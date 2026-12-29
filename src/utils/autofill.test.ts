import { describe, expect, it } from 'vitest';
import type { SearchResult } from '../types/search.ts';
import { getInlineAutofill } from './autofill.ts';

function makeResult(
  name: string,
  matchType: SearchResult['matchType'],
  old_name: string | null = null,
): SearchResult {
  return {
    company: {
      company_number: 'U74999MH2020PTC123456',
      name,
      old_name,
      status: 'Active',
      state: 'Maharashtra',
      incorporated: '2020-01-01',
      paid_up_capital_inr: 100000,
    },
    tier: 5,
    matchType,
    matchLabel: 'Partial name match',
    matchedValue: name,
    score: 0,
  };
}

describe('getInlineAutofill', () => {
  it('returns the top suggestion name when typed text is a prefix', () => {
    const top = makeResult('Udayan Healthcare Limited', 'current_partial');
    expect(getInlineAutofill('udayan heal', top)).toBe(
      'Udayan Healthcare Limited',
    );
  });

  it('returns null when typed text already equals the full name', () => {
    const top = makeResult('Udayan Healthcare Limited', 'current_exact');
    expect(getInlineAutofill('Udayan Healthcare Limited', top)).toBeNull();
  });

  it('returns null when typed text is not a prefix of the current name', () => {
    const top = makeResult('Udayan Healthcare Limited', 'current_partial');
    expect(getInlineAutofill('Healthcare', top)).toBeNull();
  });

  it('returns null for fuzzy, former-name, CIN, and browse matches', () => {
    expect(
      getInlineAutofill(
        'Kaveria',
        makeResult('Kaveria Trading', 'fuzzy_current'),
      ),
    ).toBeNull();
    expect(
      getInlineAutofill(
        'Everline',
        makeResult('Everline Foods', 'former_partial', 'Everline Foods Pvt'),
      ),
    ).toBeNull();
    expect(
      getInlineAutofill(
        'Everline',
        makeResult('Everline Foods', 'former_exact', 'Everline Foods'),
      ),
    ).toBeNull();
    expect(
      getInlineAutofill('U74999', makeResult('U74999 Corp', 'cin_partial')),
    ).toBeNull();
    expect(
      getInlineAutofill('Udayan', makeResult('Udayan Healthcare', 'browse')),
    ).toBeNull();
  });

  it('returns null when query is empty or top result is undefined', () => {
    const top = makeResult('Udayan Healthcare Limited', 'current_partial');
    expect(getInlineAutofill('', top)).toBeNull();
    expect(getInlineAutofill('Udayan', undefined)).toBeNull();
  });
});
