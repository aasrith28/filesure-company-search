import type {
  Company,
  DatasetValidationReport,
  ValidationIssue,
} from '../types/company.ts';

export const CIN_FORMAT_REGEX = /^([UL])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/;
export const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const STATE_CODE_MAP: Readonly<Record<string, string>> = {
  Delhi: 'DL',
  Gujarat: 'GJ',
  Karnataka: 'KA',
  Kerala: 'KL',
  Maharashtra: 'MH',
  Rajasthan: 'RJ',
  'Tamil Nadu': 'TN',
  Telangana: 'TG',
  'Uttar Pradesh': 'UP',
  'West Bengal': 'WB',
};

function isValidIsoCalendarDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const parts = value.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (year === undefined || month === undefined || day === undefined) {
    return false;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function hasWhitespaceAnomaly(value: string): boolean {
  return value !== value.trim() || /\s{2,}/.test(value);
}

/**
 * Returns sorted unique states present in the supplied dataset.
 */
export function getUniqueStates(companies: ReadonlyArray<Company>): string[] {
  return [...new Set(companies.map((c) => c.state))].sort((a, b) =>
    a.localeCompare(b),
  );
}

/**
 * Returns sorted unique company statuses present in the supplied dataset.
 */
export function getUniqueStatuses(companies: ReadonlyArray<Company>): string[] {
  return [...new Set(companies.map((c) => c.status))].sort((a, b) =>
    a.localeCompare(b),
  );
}

/**
 * Validates the company dataset without modifying, merging, or deleting any record.
 */
export function validateCompanyDataset(
  companies: ReadonlyArray<Company>,
): DatasetValidationReport {
  const issues: ValidationIssue[] = [];

  const missingValues = {
    company_number: 0,
    name: 0,
    old_name: 0,
    state: 0,
    incorporated: 0,
    status: 0,
    paid_up_capital_inr: 0,
  };

  let whitespaceAnomalies = 0;
  const cinCounts = new Map<string, number>();
  const invalidCompanyNumbers: string[] = [];
  const nameCounts = new Map<string, number>();
  const nameStateCounts = new Map<string, { name: string; state: string; count: number }>();
  const oldNameCounts = new Map<string, number>();
  const stateDistribution: Record<string, number> = {};
  const statusDistribution: Record<string, number> = {};
  const invalidIncorporationDates: string[] = [];
  const validDates: string[] = [];
  const validCapitals: number[] = [];
  let invalidPaidUpCapitalCount = 0;
  let companiesWithOldName = 0;
  let oldNameMatchingOwnNameCount = 0;
  let cinStateCodeMismatches = 0;
  let cinYearMismatches = 0;
  let cinEntityTypeMismatches = 0;

  const oldNameSuffixCounts = {
    pvtLtd: 0,
    privateLimited: 0,
    limited: 0,
    other: 0,
  };

  const allCurrentNames = new Set(companies.map((c) => c.name));
  let oldNameMatchingAnotherCurrentNameCount = 0;

  for (const company of companies) {
    const cin = company.company_number;

    if (!cin || cin.trim() === '') {
      missingValues.company_number += 1;
      issues.push({
        severity: 'error',
        code: 'MISSING_CIN',
        message: 'Record is missing company_number.',
      });
    } else {
      cinCounts.set(cin, (cinCounts.get(cin) ?? 0) + 1);
      if (hasWhitespaceAnomaly(cin)) {
        whitespaceAnomalies += 1;
        issues.push({
          severity: 'warning',
          code: 'WHITESPACE_ANOMALY',
          message: `company_number contains extra whitespace: "${cin}"`,
          company_number: cin,
        });
      }

      const match = cin.match(CIN_FORMAT_REGEX);
      if (!match) {
        invalidCompanyNumbers.push(cin);
        issues.push({
          severity: 'error',
          code: 'INVALID_CIN_FORMAT',
          message: `Invalid CIN format: "${cin}"`,
          company_number: cin,
        });
      } else {
        const cinStateCode = match[3];
        const cinYear = match[4];
        const cinEntityType = match[5];

        const expectedStateCode = STATE_CODE_MAP[company.state];
        if (expectedStateCode && cinStateCode !== expectedStateCode) {
          cinStateCodeMismatches += 1;
          issues.push({
            severity: 'warning',
            code: 'CIN_STATE_MISMATCH',
            message: `CIN state code "${cinStateCode}" does not match "${company.state}" (${expectedStateCode}).`,
            company_number: cin,
          });
        }

        if (company.incorporated.slice(0, 4) !== cinYear) {
          cinYearMismatches += 1;
          issues.push({
            severity: 'warning',
            code: 'CIN_YEAR_MISMATCH',
            message: `CIN year "${cinYear}" does not match incorporation date "${company.incorporated}".`,
            company_number: cin,
          });
        }

        const isPrivateName = /(Private Limited|Pvt Ltd)$/i.test(company.name);
        if ((cinEntityType === 'PTC') !== isPrivateName) {
          cinEntityTypeMismatches += 1;
          issues.push({
            severity: 'warning',
            code: 'CIN_ENTITY_MISMATCH',
            message: `CIN entity type "${cinEntityType}" does not match company name "${company.name}".`,
            company_number: cin,
          });
        }
      }
    }

    if (!company.name || company.name.trim() === '') {
      missingValues.name += 1;
      issues.push({
        severity: 'error',
        code: 'MISSING_NAME',
        message: 'Record is missing name.',
        company_number: cin,
      });
    } else {
      nameCounts.set(company.name, (nameCounts.get(company.name) ?? 0) + 1);
      if (hasWhitespaceAnomaly(company.name)) {
        whitespaceAnomalies += 1;
        issues.push({
          severity: 'warning',
          code: 'WHITESPACE_ANOMALY',
          message: `name contains extra whitespace: "${company.name}"`,
          company_number: cin,
        });
      }
    }

    if (company.old_name === null || company.old_name === '') {
      missingValues.old_name += 1;
    } else {
      companiesWithOldName += 1;
      oldNameCounts.set(
        company.old_name,
        (oldNameCounts.get(company.old_name) ?? 0) + 1,
      );

      if (hasWhitespaceAnomaly(company.old_name)) {
        whitespaceAnomalies += 1;
        issues.push({
          severity: 'warning',
          code: 'WHITESPACE_ANOMALY',
          message: `old_name contains extra whitespace: "${company.old_name}"`,
          company_number: cin,
        });
      }

      if (/Pvt\.?\s*Ltd\.?$/i.test(company.old_name)) {
        oldNameSuffixCounts.pvtLtd += 1;
      } else if (/Private Limited$/i.test(company.old_name)) {
        oldNameSuffixCounts.privateLimited += 1;
      } else if (/Limited$/i.test(company.old_name)) {
        oldNameSuffixCounts.limited += 1;
      } else {
        oldNameSuffixCounts.other += 1;
      }

      if (company.old_name === company.name) {
        oldNameMatchingOwnNameCount += 1;
      } else if (allCurrentNames.has(company.old_name)) {
        oldNameMatchingAnotherCurrentNameCount += 1;
      }
    }

    if (!company.state || company.state.trim() === '') {
      missingValues.state += 1;
      issues.push({
        severity: 'error',
        code: 'MISSING_STATE',
        message: 'Record is missing state.',
        company_number: cin,
      });
    } else {
      stateDistribution[company.state] =
        (stateDistribution[company.state] ?? 0) + 1;
      if (hasWhitespaceAnomaly(company.state)) {
        whitespaceAnomalies += 1;
      }
    }

    if (company.name && company.state) {
      const key = `${company.name}\0${company.state}`;
      const existing = nameStateCounts.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        nameStateCounts.set(key, {
          name: company.name,
          state: company.state,
          count: 1,
        });
      }
    }

    if (!company.incorporated || company.incorporated.trim() === '') {
      missingValues.incorporated += 1;
      issues.push({
        severity: 'error',
        code: 'MISSING_DATE',
        message: 'Record is missing incorporated date.',
        company_number: cin,
      });
    } else if (!isValidIsoCalendarDate(company.incorporated)) {
      invalidIncorporationDates.push(company.incorporated);
      issues.push({
        severity: 'error',
        code: 'INVALID_DATE',
        message: `Invalid incorporation date: "${company.incorporated}"`,
        company_number: cin,
      });
    } else {
      validDates.push(company.incorporated);
    }

    if (!company.status || company.status.trim() === '') {
      missingValues.status += 1;
      issues.push({
        severity: 'error',
        code: 'MISSING_STATUS',
        message: 'Record is missing status.',
        company_number: cin,
      });
    } else {
      statusDistribution[company.status] =
        (statusDistribution[company.status] ?? 0) + 1;
      if (hasWhitespaceAnomaly(company.status)) {
        whitespaceAnomalies += 1;
      }
    }

    if (company.paid_up_capital_inr === undefined || company.paid_up_capital_inr === null) {
      missingValues.paid_up_capital_inr += 1;
      issues.push({
        severity: 'error',
        code: 'MISSING_CAPITAL',
        message: 'Record is missing paid_up_capital_inr.',
        company_number: cin,
      });
    } else if (
      !Number.isInteger(company.paid_up_capital_inr) ||
      company.paid_up_capital_inr <= 0
    ) {
      invalidPaidUpCapitalCount += 1;
      issues.push({
        severity: 'error',
        code: 'INVALID_CAPITAL',
        message: `Invalid paid_up_capital_inr: ${String(company.paid_up_capital_inr)}`,
        company_number: cin,
      });
    } else {
      validCapitals.push(company.paid_up_capital_inr);
    }
  }

  const duplicateCompanyNumbers = [...cinCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([cin]) => cin);

  for (const cin of duplicateCompanyNumbers) {
    issues.push({
      severity: 'error',
      code: 'DUPLICATE_CIN',
      message: `Duplicate company_number detected: "${cin}"`,
      company_number: cin,
    });
  }

  const duplicateCurrentNameGroups = [...nameCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const duplicateCurrentNameRecordCount = duplicateCurrentNameGroups.reduce(
    (sum, group) => sum + group.count,
    0,
  );

  const duplicateNameInSameStateGroups = [...nameStateCounts.values()]
    .filter((entry) => entry.count > 1)
    .sort(
      (a, b) =>
        b.count - a.count ||
        a.name.localeCompare(b.name) ||
        a.state.localeCompare(b.state),
    );

  const duplicateOldNameGroups = [...oldNameCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([old_name, count]) => ({ old_name, count }))
    .sort((a, b) => b.count - a.count || a.old_name.localeCompare(b.old_name));

  validDates.sort();
  validCapitals.sort((a, b) => a - b);

  const minDate = validDates[0] ?? null;
  const maxDate = validDates[validDates.length - 1] ?? null;
  const minCapital = validCapitals[0] ?? null;
  const maxCapital = validCapitals[validCapitals.length - 1] ?? null;
  const medianCapital =
    validCapitals.length > 0
      ? (validCapitals[Math.floor(validCapitals.length / 2)] ?? null)
      : null;

  const hasErrors = issues.some((issue) => issue.severity === 'error');

  return {
    totalRecords: companies.length,
    uniqueCompanyNumbers: cinCounts.size,
    duplicateCompanyNumbers,
    invalidCompanyNumbers,
    missingValues,
    whitespaceAnomalies,
    duplicateCurrentNameGroups,
    duplicateCurrentNameRecordCount,
    duplicateNameInSameStateGroups,
    companiesWithOldName,
    oldNameSuffixCounts,
    duplicateOldNameGroups,
    oldNameMatchingOwnNameCount,
    oldNameMatchingAnotherCurrentNameCount,
    stateDistribution,
    statusDistribution,
    incorporationDateRange: { min: minDate, max: maxDate },
    invalidIncorporationDates,
    paidUpCapitalStats: {
      min: minCapital,
      median: medianCapital,
      max: maxCapital,
    },
    invalidPaidUpCapitalCount,
    cinStateCodeMismatches,
    cinYearMismatches,
    cinEntityTypeMismatches,
    issues,
    isValid: !hasErrors,
  };
}
