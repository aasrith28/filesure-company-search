export type CompanyStatus =
  | 'Active'
  | 'Amalgamated'
  | 'Strike Off'
  | 'Under Liquidation';

export interface Company {
  readonly company_number: string;
  readonly name: string;
  readonly old_name: string | null;
  readonly state: string;
  readonly incorporated: string;
  readonly status: CompanyStatus;
  readonly paid_up_capital_inr: number;
}

export interface ValidationIssue {
  readonly severity: 'error' | 'warning';
  readonly code: string;
  readonly message: string;
  readonly company_number?: string;
}

export interface OldNameSuffixCounts {
  readonly pvtLtd: number;
  readonly privateLimited: number;
  readonly limited: number;
  readonly other: number;
}

export interface DatasetValidationReport {
  readonly totalRecords: number;
  readonly uniqueCompanyNumbers: number;
  readonly duplicateCompanyNumbers: ReadonlyArray<string>;
  readonly invalidCompanyNumbers: ReadonlyArray<string>;
  readonly missingValues: {
    readonly company_number: number;
    readonly name: number;
    readonly old_name: number;
    readonly state: number;
    readonly incorporated: number;
    readonly status: number;
    readonly paid_up_capital_inr: number;
  };
  readonly whitespaceAnomalies: number;
  readonly duplicateCurrentNameGroups: ReadonlyArray<{
    readonly name: string;
    readonly count: number;
  }>;
  readonly duplicateCurrentNameRecordCount: number;
  readonly duplicateNameInSameStateGroups: ReadonlyArray<{
    readonly name: string;
    readonly state: string;
    readonly count: number;
  }>;
  readonly companiesWithOldName: number;
  readonly oldNameSuffixCounts: OldNameSuffixCounts;
  readonly duplicateOldNameGroups: ReadonlyArray<{
    readonly old_name: string;
    readonly count: number;
  }>;
  readonly oldNameMatchingOwnNameCount: number;
  readonly oldNameMatchingAnotherCurrentNameCount: number;
  readonly stateDistribution: Readonly<Record<string, number>>;
  readonly statusDistribution: Readonly<Record<string, number>>;
  readonly incorporationDateRange: {
    readonly min: string | null;
    readonly max: string | null;
  };
  readonly invalidIncorporationDates: ReadonlyArray<string>;
  readonly paidUpCapitalStats: {
    readonly min: number | null;
    readonly median: number | null;
    readonly max: number | null;
  };
  readonly invalidPaidUpCapitalCount: number;
  readonly cinStateCodeMismatches: number;
  readonly cinYearMismatches: number;
  readonly cinEntityTypeMismatches: number;
  readonly issues: ReadonlyArray<ValidationIssue>;
  readonly isValid: boolean;
}
