import { describe, expect, it } from 'vitest';
import companiesRaw from '../data/companies.json' with { type: 'json' };
import type { Company } from '../types/company.ts';
import {
  getUniqueStates,
  getUniqueStatuses,
  validateCompanyDataset,
} from './dataValidation.ts';

const companies = companiesRaw as Company[];

describe('FileSure company dataset validation', () => {
  const report = validateCompanyDataset(companies);

  it('loads all 600 records cleanly with zero validation errors', () => {
    expect(report.totalRecords).toBe(600);
    expect(report.isValid).toBe(true);
    expect(report.issues).toHaveLength(0);
  });

  it('has 600 unique, well-formed, internally consistent CINs', () => {
    expect(report.uniqueCompanyNumbers).toBe(600);
    expect(report.duplicateCompanyNumbers).toHaveLength(0);
    expect(report.invalidCompanyNumbers).toHaveLength(0);
    expect(report.cinStateCodeMismatches).toBe(0);
    expect(report.cinYearMismatches).toBe(0);
    expect(report.cinEntityTypeMismatches).toBe(0);
  });

  it('has no missing required values and preserves optional old_name absence', () => {
    expect(report.missingValues.company_number).toBe(0);
    expect(report.missingValues.name).toBe(0);
    expect(report.missingValues.state).toBe(0);
    expect(report.missingValues.incorporated).toBe(0);
    expect(report.missingValues.status).toBe(0);
    expect(report.missingValues.paid_up_capital_inr).toBe(0);
    expect(report.missingValues.old_name).toBe(510);
    expect(report.companiesWithOldName).toBe(90);
    expect(report.whitespaceAnomalies).toBe(0);
  });

  it('captures exact former-name suffix variations and cross-field overlaps', () => {
    expect(report.oldNameSuffixCounts).toEqual({
      pvtLtd: 35,
      privateLimited: 42,
      limited: 13,
      other: 0,
    });
    expect(report.duplicateOldNameGroups).toHaveLength(4);
    expect(report.oldNameMatchingOwnNameCount).toBe(0);
    expect(report.oldNameMatchingAnotherCurrentNameCount).toBe(30);
  });

  it('preserves all duplicate current names and same-state duplicates independently', () => {
    expect(report.duplicateCurrentNameGroups).toHaveLength(132);
    expect(report.duplicateCurrentNameRecordCount).toBe(308);
    expect(report.duplicateNameInSameStateGroups).toHaveLength(28);
    expect(report.duplicateNameInSameStateGroups[0]).toEqual({
      name: 'Indrayani Chemicals Private Limited',
      state: 'Rajasthan',
      count: 3,
    });
  });

  it('derives accurate state and status distributions directly from the dataset', () => {
    expect(report.stateDistribution).toEqual({
      'Uttar Pradesh': 70,
      Delhi: 70,
      Gujarat: 67,
      Rajasthan: 65,
      Karnataka: 62,
      Maharashtra: 60,
      'West Bengal': 57,
      'Tamil Nadu': 52,
      Kerala: 52,
      Telangana: 45,
    });
    expect(report.statusDistribution).toEqual({
      Active: 339,
      Amalgamated: 91,
      'Strike Off': 85,
      'Under Liquidation': 85,
    });
    expect(getUniqueStates(companies)).toHaveLength(10);
    expect(getUniqueStatuses(companies)).toEqual([
      'Active',
      'Amalgamated',
      'Strike Off',
      'Under Liquidation',
    ]);
  });

  it('has valid incorporation dates and positive integer paid-up capital', () => {
    expect(report.invalidIncorporationDates).toHaveLength(0);
    expect(report.incorporationDateRange).toEqual({
      min: '1985-01-05',
      max: '2024-12-17',
    });
    expect(report.invalidPaidUpCapitalCount).toBe(0);
    expect(report.paidUpCapitalStats).toEqual({
      min: 200000,
      median: 23300000,
      max: 49900000,
    });
  });

  it('detects synthetic errors when given malformed records', () => {
    const sample = companies[0]!;
    const badReport = validateCompanyDataset([
      sample,
      sample,
      {
        ...sample,
        company_number: 'INVALID-CIN',
        incorporated: '2023-02-30',
        paid_up_capital_inr: -100,
      },
    ]);
    expect(badReport.isValid).toBe(false);
    expect(badReport.duplicateCompanyNumbers).toEqual([sample.company_number]);
    expect(badReport.invalidCompanyNumbers).toEqual(['INVALID-CIN']);
    expect(badReport.invalidIncorporationDates).toEqual(['2023-02-30']);
    expect(badReport.invalidPaidUpCapitalCount).toBe(1);
  });
});
