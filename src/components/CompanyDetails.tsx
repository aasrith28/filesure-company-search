import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { Company } from '../types/company.ts';
import {
  formatCapitalExact,
  formatIncorporationDate,
} from '../utils/formatters.ts';
import { StatusBadge } from './StatusBadge.tsx';

export interface CompanyDetailsProps {
  readonly company: Company;
  readonly id: string;
}

export function CompanyDetails({ company, id }: CompanyDetailsProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyCin() {
    try {
      await navigator.clipboard.writeText(company.company_number);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      id={id}
      className="mt-4 border-t border-[#E3E6EB] bg-[#F5F6F8]/80 px-4 py-3.5 text-sm sm:rounded-b-lg sm:px-5"
    >
      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-xs font-medium text-[#5F6570]">
            Registered legal name
          </dt>
          <dd className="mt-0.5 break-words font-medium text-[#2B2D31]">
            {company.name}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs font-medium text-[#5F6570]">
            CIN / Company number
          </dt>
          <dd className="mt-0.5 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-[#2B2D31] tabular-nums">
              {company.company_number}
            </span>
            <button
              type="button"
              onClick={handleCopyCin}
              aria-label={`Copy CIN ${company.company_number}`}
              className="inline-flex min-h-[44px] items-center gap-1 rounded border border-[#D3D7DE] bg-white px-3 py-1.5 text-xs text-[#43474F] transition hover:bg-[#E6E8EC]/50 hover:text-[#2B2D31] sm:min-h-0 sm:px-2 sm:py-0.5"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-[#5F6570]">Company status</dt>
          <dd className="mt-1">
            <StatusBadge status={company.status} />
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-[#5F6570]">
            Registered state
          </dt>
          <dd className="mt-0.5 text-[#2B2D31]">{company.state}</dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-[#5F6570]">
            Incorporation date
          </dt>
          <dd className="mt-0.5 text-[#2B2D31] tabular-nums">
            {formatIncorporationDate(company.incorporated)} ({company.incorporated})
          </dd>
        </div>

        <div>
          <dt className="text-xs font-medium text-[#5F6570]">
            Paid-up capital (INR)
          </dt>
          <dd className="mt-0.5 font-medium text-[#2B2D31] tabular-nums">
            {formatCapitalExact(company.paid_up_capital_inr)}
          </dd>
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <dt className="text-xs font-medium text-[#5F6570]">
            Former company name
          </dt>
          <dd className="mt-0.5 text-[#2B2D31]">
            {company.old_name ?? (
              <span className="text-[#6B717C]">No former name on record</span>
            )}
          </dd>
        </div>
      </dl>
    </div>
  );
}
