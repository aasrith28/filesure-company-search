import { describe, expect, it } from 'vitest';
import companiesRaw from '../data/companies.json' with { type: 'json' };
import type { Company } from '../types/company.ts';
import {
  createCompanySearchEngine,
  MAX_FUZZY_QUERY_LENGTH,
} from './searchEngine.ts';
import {
  isPartialCinCandidate,
  normalizeCin,
  normalizeLegalName,
} from './normalize.ts';

const companies = companiesRaw as Company[];
const engine = createCompanySearchEngine(companies);

describe('normalization utilities', () => {
  it('normalizes casing, whitespace, punctuation, and legal abbreviations', () => {
    expect(normalizeLegalName('  Everline   Foods  Pvt. Ltd. ')).toBe(
      'everline foods private limited',
    );
    expect(normalizeLegalName('Girnar Infra (India) Limited')).toBe(
      'girnar infra india limited',
    );
  });

  it('normalizes CIN queries by stripping all spaces and uppercasing', () => {
    expect(normalizeCin('  u26441 rj 1988 plc 100137  ')).toBe(
      'U26441RJ1988PLC100137',
    );
  });

  it('rejects pure-letter queries and short fragments as partial CIN candidates', () => {
    expect(isPartialCinCandidate('10013')).toBe(false);
    expect(isPartialCinCandidate('MANTHAN')).toBe(false);
    expect(isPartialCinCandidate('PRIVATELIMITED')).toBe(false);
    expect(isPartialCinCandidate('U26441')).toBe(true);
    expect(isPartialCinCandidate('100137')).toBe(true);
    expect(isPartialCinCandidate('MH2019')).toBe(true);
  });
});

describe('FileSure company search engine', () => {
  it('matches an exact CIN in Tier 1, ignoring case and spaces', () => {
    const res = engine.search('  u26441 rj 1988 plc 100137 ');
    expect(res.results.length).toBeGreaterThanOrEqual(1);
    const top = res.results[0]!;
    expect(top.tier).toBe(1);
    expect(top.matchType).toBe('cin_exact');
    expect(top.matchLabel).toBe('Exact CIN match');
    expect(top.company.company_number).toBe('U26441RJ1988PLC100137');
    expect(top.company.name).toBe('Bluepeak Infra India Limited');
  });

  it('does NOT fuzzy-match a slightly misspelled CIN', () => {
    // Last digit changed from 7 to 8 — no record ends in 100138.
    const res = engine.search('U26441RJ1988PLC100138');
    expect(res.results).toHaveLength(0);
  });

  it('matches partial CIN substrings (>= 6 chars, ignoring spaces & case) in Tier 2', () => {
    const res = engine.search('  rj 1988 plc ');
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results.every((r) => r.tier === 2)).toBe(true);
    expect(res.results.every((r) => r.matchType === 'cin_partial')).toBe(true);
    expect(res.results.every((r) => r.matchLabel === 'Partial CIN match')).toBe(
      true,
    );
    expect(
      res.results.some((r) => r.company.company_number === 'U26441RJ1988PLC100137'),
    ).toBe(true);
  });

  it('does NOT match partial CIN fragments shorter than 6 characters', () => {
    const res = engine.search('10013');
    expect(res.results).toHaveLength(0);
  });

  it('proves ordinary name queries never return a partial-CIN match', () => {
    const nameQueries = [
      'Manthan',
      'Manthan Logistics',
      'Kaveriya Trading Private Limited',
      'Private Limited',
      'Everline Foods',
      'Orchidale Electricals (India)',
      'Indrayani Chemicals',
      'Gujarat',
    ];
    for (const query of nameQueries) {
      const res = engine.search(query);
      expect(
        res.results.some(
          (r) => r.matchType === 'cin_exact' || r.matchType === 'cin_partial',
        ),
        `Query "${query}" should never match by CIN`,
      ).toBe(false);
    }
  });

  it('ranks exact current name (Tier 3) ahead of another company exact former name (Tier 4)', () => {
    // Dataset has both current "Udayan Healthcare Limited" and another company whose old_name is "Udayan Healthcare Limited".
    const res = engine.search('Udayan Healthcare Limited');
    const tier3 = res.results.filter((r) => r.tier === 3);
    const tier4 = res.results.filter((r) => r.tier === 4);

    expect(tier3.length).toBeGreaterThanOrEqual(1);
    expect(tier4.length).toBeGreaterThanOrEqual(1);
    expect(res.results[0]!.tier).toBe(3);
    expect(res.results[0]!.matchType).toBe('current_exact');
    expect(res.results[0]!.company.name).toBe('Udayan Healthcare Limited');

    const firstTier4Index = res.results.findIndex((r) => r.tier === 4);
    expect(firstTier4Index).toBeGreaterThanOrEqual(tier3.length);
    expect(res.results[firstTier4Index]!.company.old_name).toBe(
      'Udayan Healthcare Limited',
    );
    expect(res.results[firstTier4Index]!.company.name).not.toBe(
      'Udayan Healthcare Limited',
    );
  });

  it('matches current name vs former name when abbreviation differs (Pvt Ltd vs Private Limited)', () => {
    // "U42723KL2017PTC114385" has old_name "Vasundhra Healthcare Private Limited"
    // Search with abbreviated "Pvt Ltd" — still exact match on both current & former names!
    const res = engine.search('Vasundhra Healthcare Pvt Ltd');
    const firstTier3 = res.results.find((r) => r.tier === 3);
    const firstTier4 = res.results.find((r) => r.tier === 4);

    expect(firstTier3).toBeDefined();
    expect(firstTier4).toBeDefined();
    expect(res.results.indexOf(firstTier3!)).toBeLessThan(
      res.results.indexOf(firstTier4!),
    );
    expect(firstTier4!.company.old_name).toBe(
      'Vasundhra Healthcare Private Limited',
    );

    // Search unique former name stored as "Everline Foods Pvt Ltd" using expanded "Private Limited"
    const uniqueFormer = engine.search('Everline Foods Private Limited');
    expect(uniqueFormer.results[0]!.tier).toBe(4);
    expect(uniqueFormer.results[0]!.matchType).toBe('former_exact');
    expect(uniqueFormer.results[0]!.company.company_number).toBe(
      'U91543WB1991PTC100411',
    );
    expect(uniqueFormer.results[0]!.company.name).toBe(
      'Quillon Agro India Private Limited',
    );
  });

  it('ranks partial current name (Tier 5) ahead of partial former name (Tier 6)', () => {
    const res = engine.search('Everline Foods');
    const firstTier5 = res.results.findIndex((r) => r.tier === 5);
    const firstTier6 = res.results.findIndex((r) => r.tier === 6);

    expect(firstTier6).toBeGreaterThanOrEqual(0);
    if (firstTier5 >= 0) {
      expect(firstTier5).toBeLessThan(firstTier6);
    }
    expect(res.results[firstTier6]!.company.old_name).toContain(
      'Everline Foods',
    );
  });

  it('matches misspelled company names in Tier 7 with relevant top results', () => {
    const res = engine.search('Kaveria Trding');
    expect(res.results.length).toBeGreaterThan(0);
    expect(res.results[0]!.tier).toBe(7);
    expect(res.results[0]!.company.name).toMatch(/^Kaveriya Trading/);

    // Legal boilerplate must not pollute fuzzy matches when searching a misspelled former name.
    const formerTypo = engine.search('Evrline Fods Private Limited');
    expect(formerTypo.results).toHaveLength(1);
    expect(formerTypo.results[0]!.tier).toBe(7);
    expect(formerTypo.results[0]!.matchType).toBe('fuzzy_former');
    expect(formerTypo.results[0]!.company.company_number).toBe(
      'U91543WB1991PTC100411',
    );
    expect(formerTypo.results[0]!.company.name).toBe(
      'Quillon Agro India Private Limited',
    );

    // Tight threshold avoids unrelated prefixes on multi-word typos.
    const sahyadriyaTypo = engine.search('Sahydria Helthcare');
    expect(sahyadriyaTypo.results).toHaveLength(3);
    expect(
      sahyadriyaTypo.results.every((r) =>
        r.company.name.startsWith('Sahyadriya Healthcare'),
      ),
    ).toBe(true);
  });

  it('keeps duplicate exact company names independent (never merged)', () => {
    const res = engine.search('Manthan Logistics Private Limited');
    const exactMatches = res.results.filter((r) => r.tier === 3);
    expect(exactMatches).toHaveLength(5);
    const uniqueCins = new Set(
      exactMatches.map((r) => r.company.company_number),
    );
    expect(uniqueCins.size).toBe(5);
  });

  it('keeps identical same-state duplicates independent', () => {
    const res = engine.search('Indrayani Chemicals Private Limited', {
      state: 'Rajasthan',
    });
    const exactMatches = res.results.filter((r) => r.tier === 3);
    expect(exactMatches).toHaveLength(3);
    expect(
      new Set(exactMatches.map((r) => r.company.company_number)).size,
    ).toBe(3);
  });

  it('handles case-insensitivity, punctuation, and extra whitespace', () => {
    const a = engine.search('Girnar Infra (India) Limited');
    const b = engine.search('   girnar   infra   india   limited  ');
    expect(a.results[0]!.company.company_number).toBe(
      b.results[0]!.company.company_number,
    );
    expect(b.results[0]!.tier).toBe(3);
  });

  it('combines search with state and status filters without breaking ranking', () => {
    const res = engine.search('Udayan Healthcare Limited', {
      state: 'Maharashtra',
    });
    expect(res.results.every((r) => r.company.state === 'Maharashtra')).toBe(
      true,
    );
    // Ensure tier ordering remains monotonically non-decreasing.
    for (let i = 1; i < res.results.length; i += 1) {
      expect(res.results[i]!.tier).toBeGreaterThanOrEqual(
        res.results[i - 1]!.tier,
      );
    }

    const activeOnly = engine.search('Kaveriya Trading Private Limited', {
      status: 'Active',
    });
    expect(activeOnly.results.length).toBeGreaterThan(0);
    expect(activeOnly.results.every((r) => r.company.status === 'Active')).toBe(
      true,
    );
    expect(activeOnly.results[0]!.tier).toBe(3);
  });

  it('returns all 600 records on empty search and respects clearing filters', () => {
    const empty = engine.search('');
    expect(empty.results).toHaveLength(600);
    expect(empty.totalUnfilteredMatches).toBe(600);

    const filtered = engine.search('', { state: 'Kerala', status: 'Active' });
    expect(filtered.results.length).toBeGreaterThan(0);
    expect(filtered.results.length).toBeLessThan(600);
    expect(
      filtered.results.every(
        (r) => r.company.state === 'Kerala' && r.company.status === 'Active',
      ),
    ).toBe(true);

    const cleared = engine.search('');
    expect(cleared.results).toHaveLength(600);
  });

  it('returns zero results for gibberish queries', () => {
    const res = engine.search('zzzzqx999nonexistent');
    expect(res.results).toHaveLength(0);
  });

  it('handles very long input safely by skipping fuzzy matching', () => {
    const longQuery = 'NonexistentCompanyWord '.repeat(20);
    expect(longQuery.length).toBeGreaterThan(MAX_FUZZY_QUERY_LENGTH);
    const res = engine.search(longQuery);
    expect(res.results).toHaveLength(0);
    expect(res.isFuzzySkippedForLength).toBe(true);
  });
});
