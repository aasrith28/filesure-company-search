import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { Company } from '../types/company.ts';
import type { SearchResult } from '../types/search.ts';
import { CompanyCard } from './CompanyCard.tsx';
import { Pagination } from './Pagination.tsx';

export interface SearchResultsProps {
  readonly query: string;
  readonly paginatedPrimaryResults: ReadonlyArray<SearchResult>;
  readonly similarResults: ReadonlyArray<SearchResult>;
  readonly showingOnlySimilar: boolean;
  readonly hasActiveQuery: boolean;
  readonly currentPage: number;
  readonly totalPages: number;
  readonly mainCount: number;
  readonly pageSize: number;
  readonly duplicateGroupsByName: ReadonlyMap<string, ReadonlyArray<Company>>;
  readonly onPageChange: (page: number) => void;
  readonly onCompareDuplicates: (companyName: string) => void;
}

export function SearchResults({
  query,
  paginatedPrimaryResults,
  similarResults,
  showingOnlySimilar,
  hasActiveQuery,
  currentPage,
  totalPages,
  mainCount,
  pageSize,
  duplicateGroupsByName,
  onPageChange,
  onCompareDuplicates,
}: SearchResultsProps) {
  const [showSimilar, setShowSimilar] = useState(false);
  const [similarPage, setSimilarPage] = useState(1);

  const similarTotalPages = Math.max(
    1,
    Math.ceil(similarResults.length / pageSize),
  );
  const safeSimilarPage = Math.min(Math.max(1, similarPage), similarTotalPages);
  const paginatedSimilar = similarResults.slice(
    (safeSimilarPage - 1) * pageSize,
    safeSimilarPage * pageSize,
  );

  return (
    <div className="space-y-4">
      {showingOnlySimilar && (
        <p className="rounded-lg border border-[#D3D7DE] bg-[#F5F6F8] px-3.5 py-2 text-xs text-[#43474F]">
          No exact or partial matches found. Showing{' '}
          <span className="font-semibold text-[#2B2D31]">
            {mainCount} similar {mainCount === 1 ? 'match' : 'matches'}
          </span>{' '}
          based on spelling similarity.
        </p>
      )}

      <div className="space-y-3" role="list" aria-label="Company search results">
        {paginatedPrimaryResults.map((result) => {
          const duplicateCount =
            duplicateGroupsByName.get(result.company.name)?.length ?? 1;
          return (
            <div key={result.company.company_number} role="listitem">
              <CompanyCard
                result={result}
                query={query}
                showMatchReason={hasActiveQuery}
                duplicateCount={duplicateCount}
                onCompareDuplicates={onCompareDuplicates}
                muted={showingOnlySimilar}
              />
            </div>
          );
        })}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={mainCount}
        pageSize={pageSize}
        onPageChange={(page) => {
          onPageChange(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        label="Main results pagination"
      />

      {similarResults.length > 0 && (
        <section
          aria-label="Similar company name matches"
          className="rounded-xl border border-[#D3D7DE] bg-[#F5F6F8]/80"
        >
          <button
            type="button"
            onClick={() => setShowSimilar((prev) => !prev)}
            aria-expanded={showSimilar}
            aria-controls="similar-names-panel"
            className="flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left transition hover:bg-white/60 sm:px-5"
          >
            <div>
              <h2 className="text-sm font-semibold text-[#2B2D31]">
                Similar names ({similarResults.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#5F6570]">
                Approximate matches based on spelling similarity.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#D3D7DE] bg-white px-2.5 py-1 text-xs font-medium text-[#2B2D31]">
              {showSimilar ? (
                <>
                  <span>Hide</span>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span>Show</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
            </span>
          </button>

          {showSimilar && (
            <div
              id="similar-names-panel"
              className="space-y-3 border-t border-[#D3D7DE] px-3 py-4 sm:px-4"
            >
              <div
                className="space-y-3"
                role="list"
                aria-label="Similar name matches list"
              >
                {paginatedSimilar.map((result) => {
                  const duplicateCount =
                    duplicateGroupsByName.get(result.company.name)?.length ?? 1;
                  return (
                    <div key={result.company.company_number} role="listitem">
                      <CompanyCard
                        result={result}
                        query={query}
                        showMatchReason
                        duplicateCount={duplicateCount}
                        onCompareDuplicates={onCompareDuplicates}
                        muted
                      />
                    </div>
                  );
                })}
              </div>

              <Pagination
                currentPage={safeSimilarPage}
                totalPages={similarTotalPages}
                totalItems={similarResults.length}
                pageSize={pageSize}
                onPageChange={setSimilarPage}
                label="Similar names pagination"
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
