'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import { alertSuccess, alertError, confirmDelete } from '@/lib/alerts';
import type { ContactInquiry } from '@/lib/types';

function fmt(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[130px_1fr] gap-3 py-[9px] border-b border-[#f1ece0] text-[13.5px] max-[480px]:grid-cols-1 max-[480px]:gap-1">
      <div className="text-[12px] font-semibold uppercase tracking-[0.04em] text-ink-400">{label}</div>
      <div className="text-ink-900 break-words">{children}</div>
    </div>
  );
}

export default function ContactInquiryPage() {
  const { token } = useAuth();

  const [rows, setRows] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<ContactInquiry | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listContactInquiries(token as string);
      setRows(res.data.inquiries);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load inquiries');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.name, r.email, r.phone || '', r.enquiry_type || ''].some((v) => v.toLowerCase().includes(q))
    );
  }, [rows, search]);

  const pageSize = usePageSize();

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(filtered, page, pageSize);

  async function openView(row: ContactInquiry) {
    // Fetch the single record so the detail is always what is stored (the list already has it, this is just the
    // eye-icon "detail" call), falling back to the row we have if the request fails.
    setViewing(row);
    try {
      const res = await api.getContactInquiry(token as string, row.id);
      setViewing(res.data.inquiry);
    } catch {
      /* keep the row from the list */
    }
  }

  async function handleDelete(row: ContactInquiry) {
    const ok = await confirmDelete(`inquiry from "${row.name}"`);
    if (!ok) return;
    try {
      await api.deleteContactInquiry(token as string, row.id);
      setViewing(null);
      await load();
      alertSuccess('Inquiry deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Contact Inquiry</h1>
          <p className={ui.subtitle}>Messages sent through the website&apos;s Contact Us form (newest first)</p>
        </div>
      </div>

      <div className={ui.card}>
        <div className={ui.searchRow}>
          <input
            className={ui.searchInput}
            placeholder="Search by name, email, phone or type…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <div className={ui.tableWrap}>
          <table className={cn(ui.table, 'min-w-[720px]')}>
            <thead>
              <tr>
                <th className={ui.th}>#</th>
                <th className={ui.th}>Name</th>
                <th className={ui.th}>Email</th>
                <th className={ui.th}>Phone</th>
                <th className={ui.th}>Enquiry Type</th>
                <th className={ui.th}>Date</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={7} className={ui.emptyRow}>{search ? 'No inquiries match your search.' : 'No inquiries yet.'}</td></tr>
              ) : (
                pageItems.map((row) => (
                  <tr key={row.id}>
                    <td className={ui.td}>{row.id}</td>
                    <td className={ui.td}>{row.name}</td>
                    <td className={ui.td}>{row.email}</td>
                    <td className={ui.td}>{row.phone || '—'}</td>
                    <td className={ui.td}>{row.enquiry_type || '—'}</td>
                    <td className={cn(ui.td, 'whitespace-nowrap')}>{fmt(row.created_at)}</td>
                    <td className={cn(ui.td, 'text-right')}>
                      <div className="inline-flex gap-2">
                        <button className={cn(ui.iconButton, 'inline-flex items-center')} onClick={() => openView(row)} aria-label={`View inquiry from ${row.name}`} title="View">
                          <EyeIcon />
                        </button>
                        <button className={ui.dangerButton} onClick={() => handleDelete(row)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={safePage} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPageChange={setPage} />
      </div>

      {viewing && (
        <Modal title="Inquiry Detail" onClose={() => setViewing(null)} maxWidth={560}>
          <div>
            <DetailRow label="Name">{viewing.name}</DetailRow>
            <DetailRow label="Email"><a className="text-gold-700 underline" href={`mailto:${viewing.email}`}>{viewing.email}</a></DetailRow>
            <DetailRow label="Phone">{viewing.phone || '—'}</DetailRow>
            <DetailRow label="Enquiry Type">{viewing.enquiry_type || '—'}</DetailRow>
            <DetailRow label="Date">{fmt(viewing.created_at)}</DetailRow>
            <DetailRow label="Message"><span className="whitespace-pre-wrap">{viewing.message}</span></DetailRow>
          </div>
          <div className={ui.modalActions}>
            <button type="button" className={ui.dangerButton} onClick={() => handleDelete(viewing)}>Delete</button>
            <button type="button" className={ui.secondaryButton} onClick={() => setViewing(null)}>Close</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
