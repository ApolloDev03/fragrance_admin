'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Pagination from '@/components/Pagination';
import Modal from '@/components/Modal';
import { paginate, usePageSize } from '@/lib/pagination';
import { alertSuccess, alertError, confirmDelete } from '@/lib/alerts';
import type { DistributorInquiry } from '@/lib/types';

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[115px_1fr] gap-3 border-b border-[#f1ece0] py-[10px] text-sm max-[480px]:grid-cols-1 max-[480px]:gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">{label}</span>
      <span className="break-words text-ink-900">{children}</span>
    </div>
  );
}

export default function DistributorInquiriesPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState<DistributorInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<DistributorInquiry | null>(null);
  const pageSize = usePageSize();

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.listDistributorInquiries(token);
      if (!res.success) throw new Error('Failed to load distributor enquiries');
      setRows(Array.isArray(res.data?.distributors) ? res.data.distributors : []);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load distributor enquiries');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => !query ||
      [row.name, row.email, row.phone, row.location, String(row.id)]
        .some((value) => (value ?? '').toLowerCase().includes(query))
    );
  }, [rows, search]);

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(filtered, page, pageSize);

  async function handleDelete(row: DistributorInquiry) {
    if (!token || deletingId !== null) return;
    const confirmed = await confirmDelete(`distributor enquiry from "${row.name}"`);
    if (!confirmed) return;
    setDeletingId(row.id);
    try {
      const res = await api.deleteDistributorInquiry(token, row.id);
      if (!res.success) throw new Error('Could not delete distributor enquiry');
      setRows((current) => current.filter((item) => item.id !== row.id));
      setViewing((current) => current?.id === row.id ? null : current);
      alertSuccess('Distributor enquiry deleted successfully');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to delete distributor enquiry');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Distributor Inquiry</h1>
          <p className={ui.subtitle}>Distributor applications received from the F&G website</p>
        </div>
        <button type="button" className={ui.secondaryButton} onClick={() => void load()} disabled={loading}>Refresh</button>
      </div>
      <div className={ui.card}>
        <div className={ui.searchRow}>
          <input
            className={ui.searchInput}
            placeholder="Search name, email, phone, location or ID…"
            value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            aria-label="Search distributor enquiries"
          />
        </div>
        <div className={ui.tableWrap}>
          <table className={cn(ui.table, 'min-w-[760px]')}>
            <thead><tr>
              <th className={ui.th}>#</th>
              <th className={ui.th}>Name</th>
              <th className={ui.th}>Email</th>
              <th className={ui.th}>Phone</th>
              <th className={ui.th}>Location</th>
              <th className={ui.th}>Received On</th>
              <th className={cn(ui.th, 'text-right')}>Actions</th>
            </tr></thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className={ui.emptyRow}>Loading enquiries…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={7} className={ui.emptyRow}>{search ? 'No matching enquiries found.' : 'No distributor enquiries yet.'}</td></tr>
              ) : pageItems.map((row) => (
                <tr key={row.id}>
                  <td className={ui.td}>{row.id}</td>
                  <td className={ui.td}>{row.name}</td>
                  <td className={ui.td}>{row.email}</td>
                  <td className={ui.td}>{row.phone || '—'}</td>
                  <td className={ui.td}>{row.location || '—'}</td>
                  <td className={cn(ui.td, 'whitespace-nowrap')}>{formatDate(row.created_at)}</td>
                  <td className={cn(ui.td, 'text-right')}>
                    <div className="inline-flex items-center gap-2">
                      <button type="button" className={ui.secondaryButton} onClick={() => setViewing(row)} aria-label={`View enquiry from ${row.name}`}>View</button>
                      <button type="button" className={ui.dangerButton} disabled={deletingId !== null} onClick={() => void handleDelete(row)}>
                        {deletingId === row.id ? 'Deleting…' : 'Delete'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={safePage} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPageChange={setPage} />
      </div>
      {viewing && (
        <Modal title="Distributor Enquiry Detail" onClose={() => setViewing(null)} maxWidth={560}>
          <div>
            <DetailRow label="Name">{viewing.name}</DetailRow>
            <DetailRow label="Email"><a className="text-gold-700 underline" href={`mailto:${viewing.email}`}>{viewing.email}</a></DetailRow>
            <DetailRow label="Phone">{viewing.phone}</DetailRow>
            <DetailRow label="Location">{viewing.location}</DetailRow>
            <DetailRow label="Received">{formatDate(viewing.created_at)}</DetailRow>
            {viewing.updated_at && <DetailRow label="Updated">{formatDate(viewing.updated_at)}</DetailRow>}
          </div>
          <div className={ui.modalActions}>
            <button type="button" className={ui.dangerButton} disabled={deletingId !== null} onClick={() => void handleDelete(viewing)}>Delete</button>
            <button type="button" className={ui.secondaryButton} onClick={() => setViewing(null)}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
