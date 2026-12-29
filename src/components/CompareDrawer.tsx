import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { Company } from '../types/company.ts';
import {
  formatCapitalExact,
  formatIncorporationDate,
} from '../utils/formatters.ts';
import { StatusBadge } from './StatusBadge.tsx';

export interface CompareDrawerProps {
  readonly companyName: string | null;
  readonly companies: ReadonlyArray<Company>;
  readonly onClose: () => void;
}

function hasDifference(values: ReadonlyArray<string>): boolean {
  return new Set(values).size > 1;
}

export function CompareDrawer({
  companyName,
  companies,
  onClose,
}: CompareDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!companyName) {
      return;
    }

    const previousFocus = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [companyName, onClose]);

  if (!companyName || companies.length < 2) {
    return null;
  }

  const stateDiff = hasDifference(companies.map((c) => c.state));
  const dateDiff = hasDifference(companies.map((c) => c.incorporated));
  const statusDiff = hasDifference(companies.map((c) => c.status));
  const capitalDiff = hasDifference(
    companies.map((c) => String(c.paid_up_capital_inr)),
  );
  const oldNameDiff = hasDifference(companies.map((c) => c.old_name ?? ''));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2D31]/50 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-dialog-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-[#D3D7DE] bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E3E6EB] px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-[#C8102E] uppercase">
              Same legal name · {companies.length} independent records
            </p>
            <h2
              id="compare-dialog-title"
              className="mt-1 break-words text-lg font-semibold text-[#2B2D31]"
            >
              {companyName}
            </h2>
            <p className="mt-1 text-xs text-[#5F6570]">
              Each record has a unique CIN and must be treated as a separate
              legal entity. Rows with differences are highlighted.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close comparison dialog"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D3D7DE] text-[#43474F] transition hover:bg-[#F5F6F8] hover:text-[#2B2D31]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-auto p-4 sm:p-6">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#D3D7DE]">
                <th className="w-32 py-2.5 pr-3 text-xs font-semibold text-[#5F6570] uppercase">
                  Field
                </th>
                {companies.map((company, index) => (
                  <th
                    key={company.company_number}
                    className="min-w-[150px] px-2.5 py-2.5 text-xs font-semibold text-[#2B2D31]"
                  >
                    Record {index + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E6EB]">
              <tr className="bg-[#F5F6F8]/60">
                <th className="py-3 pr-4 text-xs font-medium text-[#5F6570]">
                  CIN
                </th>
                {companies.map((company) => (
                  <td
                    key={company.company_number}
                    className="px-3 py-3 font-mono text-xs font-medium text-[#2B2D31] tabular-nums"
                  >
                    {company.company_number}
                  </td>
                ))}
              </tr>
              <tr className={stateDiff ? 'bg-amber-50/40' : ''}>
                <th className="py-3 pr-4 text-xs font-medium text-[#5F6570]">
                  State
                </th>
                {companies.map((company) => (
                  <td
                    key={company.company_number}
                    className="px-3 py-3 text-[#2B2D31]"
                  >
                    {company.state}
                  </td>
                ))}
              </tr>
              <tr className={dateDiff ? 'bg-amber-50/40' : ''}>
                <th className="py-3 pr-4 text-xs font-medium text-[#5F6570]">
                  Incorporated
                </th>
                {companies.map((company) => (
                  <td
                    key={company.company_number}
                    className="px-3 py-3 text-[#2B2D31] tabular-nums"
                  >
                    {formatIncorporationDate(company.incorporated)}
                  </td>
                ))}
              </tr>
              <tr className={statusDiff ? 'bg-amber-50/40' : ''}>
                <th className="py-3 pr-4 text-xs font-medium text-[#5F6570]">
                  Status
                </th>
                {companies.map((company) => (
                  <td key={company.company_number} className="px-3 py-3">
                    <StatusBadge status={company.status} />
                  </td>
                ))}
              </tr>
              <tr className={capitalDiff ? 'bg-amber-50/40' : ''}>
                <th className="py-3 pr-4 text-xs font-medium text-[#5F6570]">
                  Paid-up capital
                </th>
                {companies.map((company) => (
                  <td
                    key={company.company_number}
                    className="px-3 py-3 font-medium text-[#2B2D31] tabular-nums"
                  >
                    {formatCapitalExact(company.paid_up_capital_inr)}
                  </td>
                ))}
              </tr>
              <tr className={oldNameDiff ? 'bg-amber-50/40' : ''}>
                <th className="py-3 pr-4 text-xs font-medium text-[#5F6570]">
                  Former name
                </th>
                {companies.map((company) => (
                  <td
                    key={company.company_number}
                    className="px-3 py-3 text-xs text-[#2B2D31]"
                  >
                    {company.old_name ?? (
                      <span className="text-[#6B717C]">None on record</span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <div className="flex justify-end border-t border-[#E3E6EB] bg-[#F5F6F8] px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#2B2D31] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#1E2024]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
