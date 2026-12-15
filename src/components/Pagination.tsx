'use client';

import { cn } from '@/lib/cn';
import { PAGE_SIZE_OPTIONS, setPageSize } from '@/lib/pagination';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

// Footer of every admin listing: "Showing a–b of N", a rows-per-page selector (20 / 25 / 50) and Prev / Next.
export default function Pagination({ page, totalPages, totalItems, pageSize, onPageChange }: PaginationProps) {
  if (totalItems === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);

  const buttonClass = (disabled: boolean) =>
    cn(
      'border rounded-lg px-[14px] py-[7px] text-[13px] font-semibold',
      disabled ? 'bg-[#f4f4f2] text-ink-400 border-border cursor-not-allowed' : 'bg-white text-ink-900 border-border cursor-pointer'
    );

  return (
    <div className="flex items-center justify-between flex-wrap gap-3 px-4 py-[14px]" data-testid="pagination">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-[12.5px] text-ink-400" data-testid="pagination-summary">
          Showing {from}–{to} of {totalItems}
        </span>
        <label className="flex items-center gap-2 text-[12.5px] text-ink-400">
          Rows per page
          <select
            data-testid="page-size-select"
            className="border border-border rounded-lg bg-white text-ink-900 text-[13px] px-2 py-[5px]"
            value={pageSize}
            onChange={(e) => { setPageSize(Number(e.target.value)); onPageChange(1); }}
          >
            {PAGE_SIZE_OPTIONS.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      {totalPages > 1 && (
        <div className="flex items-center gap-2">
          <button className={buttonClass(page <= 1)} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            ← Prev
          </button>
          <span className="text-[13px] text-ink-700 min-w-[70px] text-center">
            Page {page} / {totalPages}
          </span>
          <button className={buttonClass(page >= totalPages)} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
