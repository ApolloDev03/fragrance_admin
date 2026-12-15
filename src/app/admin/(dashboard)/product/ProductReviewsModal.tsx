'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Modal from '@/components/Modal';
import { alertSuccess, alertError } from '@/lib/alerts';
import type { Product, ProductReview, ReviewCounts, ReviewStatus } from '@/lib/types';

const PAGE_SIZE = 10;

const STATUS_LABEL: Record<ReviewStatus, string> = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' };
const STATUS_ORDER: ReviewStatus[] = ['pending', 'approved', 'rejected'];

type Filter = 'all' | ReviewStatus;

interface ProductReviewsModalProps {
  product: Product;
  onClose: () => void;
}

function Stars({ rating }: { rating: number }) {
  return (
    <span aria-label={`${rating} out of 5`} className="text-[#c9a227] tracking-[1px] whitespace-nowrap">
      {'★'.repeat(rating)}<span className="text-[#d8d5cc]">{'★'.repeat(Math.max(0, 5 - rating))}</span>
    </span>
  );
}

function fmtDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// v18: Product Master -> "Reviews" icon. Lists the customer reviews of ONE product and lets the admin set each review to
// Pending, Approved or Rejected (only Approved reviews are public on the website).
export default function ProductReviewsModal({ product, onClose }: ProductReviewsModalProps) {
  const { token } = useAuth();
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [counts, setCounts] = useState<ReviewCounts>({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listProductReviews(token as string, {
        product_id: product.id,
        status: filter === 'all' ? undefined : filter,
        page,
        pageSize: PAGE_SIZE,
      });
      setReviews(res.data.reviews);
      if (res.data.counts) setCounts(res.data.counts);
      setTotalPages(res.data.pagination.totalPages);
      // a page that no longer exists (e.g. after the last row of a filter changed status) -> go back
      if (page > res.data.pagination.totalPages) setPage(res.data.pagination.totalPages);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  }, [token, product.id, filter, page]);

  useEffect(() => {
    load();
  }, [load]);

  async function changeStatus(review: ProductReview, status: ReviewStatus) {
    if (status === review.status) return;
    setSavingId(review.id);
    try {
      await api.updateProductReviewStatus(token as string, review.id, status);
      alertSuccess(`Review marked ${STATUS_LABEL[status].toLowerCase()}`);
      await load(); // refreshes the rows (it may leave the current filter) and the counts
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to update the review');
    } finally {
      setSavingId(null);
    }
  }

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: counts.total },
    ...STATUS_ORDER.map((s) => ({ key: s as Filter, label: STATUS_LABEL[s], count: counts[s] })),
  ];

  return (
    <Modal title={`Reviews — ${product.name}`} onClose={onClose} maxWidth={860}>
      <div className="flex flex-wrap gap-2 mb-4" role="tablist" data-testid="review-tabs">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={filter === t.key}
            data-testid={`review-tab-${t.key}`}
            onClick={() => { setFilter(t.key); setPage(1); }}
            className={cn(
              'rounded-full border px-3 py-[6px] text-[12.5px] font-semibold cursor-pointer',
              filter === t.key ? 'bg-gold-700 text-white border-gold-700' : 'bg-white text-ink-700 border-border'
            )}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      <div className={ui.tableWrap}>
        <table className={cn(ui.table, 'min-w-[560px]')} data-testid="reviews-table">
          <thead>
            <tr>
              <th className={ui.th}>Customer</th>
              <th className={ui.th}>Rating</th>
              <th className={ui.th}>Review</th>
              <th className={ui.th}>Date</th>
              <th className={ui.th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {loading && reviews.length === 0 ? (
              <tr><td colSpan={5} className={ui.emptyRow}>Loading…</td></tr>
            ) : reviews.length === 0 ? (
              <tr><td colSpan={5} className={ui.emptyRow}>{filter === 'all' ? 'No reviews for this product yet.' : `No ${STATUS_LABEL[filter].toLowerCase()} reviews.`}</td></tr>
            ) : (
              reviews.map((r) => (
                <tr key={r.id} data-testid={`review-row-${r.id}`}>
                  <td className={ui.td}>{r.customer_name}</td>
                  <td className={ui.td}><Stars rating={r.rating} /></td>
                  <td className={cn(ui.td, 'max-w-[280px] whitespace-pre-wrap break-words')}>{r.comment}</td>
                  <td className={cn(ui.td, 'whitespace-nowrap')}>{fmtDate(r.created_at)}</td>
                  <td className={ui.td}>
                    <select
                      className={cn(ui.select, 'min-w-[120px]')}
                      value={r.status}
                      disabled={savingId === r.id}
                      aria-label={`Status of the review by ${r.customer_name}`}
                      data-testid={`review-status-${r.id}`}
                      onChange={(e) => changeStatus(r, e.target.value as ReviewStatus)}
                    >
                      {STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 pt-3">
          <button type="button" className={ui.secondaryButton} disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span className="text-[13px] text-ink-700">Page {page} / {totalPages}</span>
          <button type="button" className={ui.secondaryButton} disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}

      <div className={ui.modalActions}>
        <button type="button" className={ui.secondaryButton} onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
