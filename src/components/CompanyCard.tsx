import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  GitCompareArrows,
  History,
} from 'lucide-react';
import type { Company } from '../types/company.ts';
import type { SearchMatchType, SearchResult } from '../types/search.ts';
import { copyToClipboard } from '../utils/copyToClipboard.ts';
import {
  formatCapitalCompact,
  formatIncorporationDate,
} from '../utils/formatters.ts';
import {
  getHighlightSegments,
  type HighlightField,
} from '../utils/highlight.ts';
import { CompanyDetails } from './CompanyDetails.tsx';
import { StatusBadge } from './StatusBadge.tsx';

function renderHighlighted(
  text: string,
  query: string,
  matchType: SearchMatchType,
  field: HighlightField,
) {
  const segments = getHighlightSegments(text, query, matchType, field);
  if (segments.length === 1 && !segments[0]?.highlighted) {
    return text;
  }
  return segments.map((segment, index) =>
    segment.highlighted ? (
      <mark
        key={index}
        className="rounded-sm bg-amber-200/70 px-0.5 text-inherit"
      >
        {segment.text}
      </mark>
    ) : (
      <span key={index}>{segment.text}</span>
    ),
  );
}

function getMatchBadgeClass(matchType: SearchMatchType): string {
  switch (matchType) {
    case 'cin_exact':
    case 'cin_partial':
      return 'border-[#2B2D31]/20 bg-[#2B2D31]/8 text-[#2B2D31]';
    case 'former_exact':
    case 'former_partial':
      return 'border-amber-200 bg-amber-50 text-amber-900';
    case 'fuzzy_current':
    case 'fuzzy_former':
      return 'border-[#D3D7DE] bg-[#F5F6F8] text-[#43474F]';
    default:
      return 'border-[#D3D7DE] bg-white text-[#43474F]';
  }
}

export interface CompanyCardProps {
  readonly result: SearchResult;
  readonly query: string;
  readonly showMatchReason: boolean;
  readonly duplicateCount: number;
  readonly onCompareDuplicates: (companyName: string) => void;
  readonly muted?: boolean;
}

export function CompanyCard({
  result,
  query,
  showMatchReason,
  duplicateCount,
  onCompareDuplicates,
  muted = false,
}: CompanyCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>(
    'idle',
  );
  const copyTimerRef = useRef<number | null>(null);
  const { company, matchLabel, matchType } = result;
  const detailsId = `details-${company.company_number}`;
  const isFormerMatch =
    matchType === 'former_exact' ||
    matchType === 'former_partial' ||
    matchType === 'fuzzy_former';

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function handleCopyCin() {
    const ok = await copyToClipboard(company.company_number);
    setCopyStatus(ok ? 'copied' : 'error');
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopyStatus('idle');
      copyTimerRef.current = null;
    }, 2500);
  }

  return (
    <article
      className={`overflow-hidden rounded-xl border border-[#D3D7DE] bg-white shadow-[0_1px_2px_rgba(43,45,49,0.04)] transition hover:border-[#B6BCC6] ${
        muted ? 'border-[#DCE0E6]' : ''
      }`}
    >
      <div className="px-4 pt-4 sm:px-5 sm:pt-4.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="min-w-0 break-words text-base font-semibold leading-snug text-[#2B2D31]">
                {renderHighlighted(company.name, query, matchType, 'name')}
              </h3>
              {showMatchReason && matchType !== 'browse' && (
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${getMatchBadgeClass(
                    matchType,
                  )}`}
                >
                  {matchLabel}
                </span>
              )}
            </div>

            {company.old_name && (
              <p
                className={`mt-1 flex items-start gap-1.5 text-xs ${
                  isFormerMatch
                    ? 'font-medium text-amber-900'
                    : 'text-[#5F6570]'
                }`}
              >
                <History
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">
                  Formerly:{' '}
                  {renderHighlighted(
                    company.old_name,
                    query,
                    matchType,
                    'old_name',
                  )}
                </span>
              </p>
            )}
          </div>

          <div className="shrink-0">
            <StatusBadge status={company.status} />
          </div>
        </div>

        <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <dt className="text-[#5F6570]">CIN</dt>
            <dd className="mt-0.5 font-mono text-[12px] font-medium text-[#2B2D31] tabular-nums break-all sm:break-normal">
              {renderHighlighted(
                company.company_number,
                query,
                matchType,
                'cin',
              )}
            </dd>
          </div>
          <div>
            <dt className="text-[#5F6570]">State</dt>
            <dd className="mt-0.5 font-medium text-[#2B2D31]">
              {company.state}
            </dd>
          </div>
          <div>
            <dt className="text-[#5F6570]">Incorporated</dt>
            <dd className="mt-0.5 font-medium text-[#2B2D31] tabular-nums">
              {formatIncorporationDate(company.incorporated)}
            </dd>
          </div>
          <div>
            <dt className="text-[#5F6570]">Paid-up capital</dt>
            <dd className="mt-0.5 font-medium text-[#2B2D31] tabular-nums">
              {formatCapitalCompact(company.paid_up_capital_inr)}
            </dd>
          </div>
        </dl>
      </div>

      <div
        className={`mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E6EB]/80 px-4 py-2.5 sm:px-5 ${
          expanded ? 'border-b-0' : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyCin}
            aria-label={`Copy CIN ${company.company_number}`}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition sm:min-h-0 sm:min-w-0 sm:px-2.5 sm:py-1 ${
              copyStatus === 'copied'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : copyStatus === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-[#D3D7DE] bg-white text-[#2B2D31] hover:border-[#2B2D31]/40 hover:bg-[#F5F6F8]'
            }`}
          >
            {copyStatus === 'copied' ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : copyStatus === 'error' ? (
              <>
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy failed</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy CIN</span>
              </>
            )}
          </button>
          <span className="sr-only" role="status" aria-live="polite">
            {copyStatus === 'copied'
              ? `Copied CIN ${company.company_number}`
              : copyStatus === 'error'
                ? 'Failed to copy CIN to clipboard'
                : ''}
          </span>
          {duplicateCount > 1 && (
            <button
              type="button"
              onClick={() => onCompareDuplicates(company.name)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[#D3D7DE] bg-[#F5F6F8] px-3 py-2 text-xs font-medium text-[#2B2D31] transition hover:border-[#2B2D31]/40 hover:bg-[#E6E8EC]/70 sm:min-h-0 sm:px-2.5 sm:py-1"
            >
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Same name ({duplicateCount}) · Compare</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls={detailsId}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-md px-3 py-2 text-xs font-medium text-[#43474F] transition hover:bg-[#F5F6F8] hover:text-[#2B2D31] sm:min-h-0 sm:px-2 sm:py-1"
        >
          <span>{expanded ? 'Hide details' : 'Details'}</span>
          {expanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {expanded && <CompanyDetails company={company} id={detailsId} />}
    </article>
  );
}

export type { Company };
