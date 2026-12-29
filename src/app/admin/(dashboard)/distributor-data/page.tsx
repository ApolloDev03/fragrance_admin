'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import { alertSuccess, alertError, confirmDelete } from '@/lib/alerts';
import type { DistributorRecord } from '@/lib/types';

function fmt(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// v21: distributors who filled the website's distributor form (list + delete only)
export default function DistributorDataPage() {
  const { token } = useAuth();

  const [rows, setRows] = useState<DistributorRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = usePageSize();

  async function load() {
    setLoading(true);
    try {
      const res = await api.listDistributors(token as string);
      setRows(res.data.distributors);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load distributor data');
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
    return rows.filter((r) => [r.name, r.email, r.phone, r.location].some((v) => (v || '').toLowerCase().includes(q)));
  }, [rows, search]);

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(filtered, page, pageSize);

  async function handleDelete(row: DistributorRecord) {
    const ok = await confirmDelete(`distributor "${row.name}"`);
    if (!ok) return;
    try {
      await api.deleteDistributor(token as string, row.id);
      await load();
      alertSuccess('Distributor record deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Distributor Data</h1>
          <p className={ui.subtitle}>Details submitted through the website&apos;s distributor form (newest first)</p>
        </div>
      </div>

      <div className={ui.card}>
        <div className={ui.searchRow}>
          <input
            className={ui.searchInput}
            placeholder="Search by name, email, phone or location…"
            value={search}
            data-testid="distributor-search"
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
                <th className={ui.th}>Location</th>
                <th className={ui.th}>Created</th>
                <th className={ui.th}>Updated</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={8} className={ui.emptyRow}>{search ? 'No records match your search.' : 'No distributor data yet.'}</td></tr>
              ) : (
                pageItems.map((row) => (
                  <tr key={row.id}>
                    <td className={ui.td}>{row.id}</td>
                    <td className={ui.td}>{row.name}</td>
                    <td className={ui.td}><a className="text-gold-700 underline" href={`mailto:${row.email}`}>{row.email}</a></td>
                    <td className={ui.td}>{row.phone}</td>
                    <td className={ui.td}>{row.location}</td>
                    <td className={cn(ui.td, 'whitespace-nowrap')}>{fmt(row.created_at)}</td>
                    <td className={cn(ui.td, 'whitespace-nowrap')}>{fmt(row.updated_at)}</td>
                    <td className={cn(ui.td, 'text-right')}>
                      <button className={ui.dangerButton} onClick={() => handleDelete(row)}>Delete</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={safePage} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPageChange={setPage} />
      </div>
    </div>
  );
}
