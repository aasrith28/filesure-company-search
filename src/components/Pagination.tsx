import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly totalItems: number;
  readonly pageSize: number;
  readonly onPageChange: (page: number) => void;
  readonly label?: string;
}

function getPageNumbers(
  current: number,
  total: number,
): ReadonlyArray<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) {
    pages.push('ellipsis');
  }
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) {
    pages.push('ellipsis');
  }
  pages.push(total);
  return pages;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  label = 'Results pagination',
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <nav
      aria-label={label}
      className="flex flex-col items-center justify-between gap-3 rounded-xl border border-[#D3D7DE] bg-white px-4 py-3 text-sm sm:flex-row"
    >
      <p className="text-xs text-[#5F6570] tabular-nums">
        Showing <span className="font-medium text-[#2B2D31]">{startItem}</span>–
        <span className="font-medium text-[#2B2D31]">{endItem}</span> of{' '}
        <span className="font-medium text-[#2B2D31]">{totalItems}</span>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D3D7DE] bg-white px-2.5 text-xs font-medium text-[#2B2D31] transition hover:bg-[#F5F6F8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </button>

        {pageNumbers.map((page, idx) =>
          page === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-2 text-xs text-[#5F6570]"
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-label={`Page ${page}`}
              aria-current={page === currentPage ? 'page' : undefined}
              className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-medium tabular-nums transition ${
                page === currentPage
                  ? 'bg-[#2B2D31] text-white'
                  : 'border border-transparent text-[#43474F] hover:border-[#D3D7DE] hover:bg-[#F5F6F8]'
              }`}
            >
              {page}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D3D7DE] bg-white px-2.5 text-xs font-medium text-[#2B2D31] transition hover:bg-[#F5F6F8] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
