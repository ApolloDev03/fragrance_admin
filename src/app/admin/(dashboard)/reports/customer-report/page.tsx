'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import { alertError } from '@/lib/alerts';
import OrderDetailModal from '@/components/OrderDetailModal';
import type { CustomerReportRow } from '@/lib/types';

interface CustomerReportFilters {
  customerName: string;
  orderNumber: string;
  fromDate: string;
  toDate: string;
}

const EMPTY_FILTERS: CustomerReportFilters = { customerName: '', orderNumber: '', fromDate: '', toDate: '' };

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function CustomerReportPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState<CustomerReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<CustomerReportFilters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<Partial<CustomerReportFilters>>({});
  const [detailOrderId, setDetailOrderId] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getCustomerReport(token as string, applied);
      setRows(res.data.rows);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load customer report');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, applied]);

  const pageSize = usePageSize();

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(rows, page, pageSize);

  async function handlePdf(row: CustomerReportRow) {
    try {
      await api.openOrderPdf(token as string, row.id);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to open PDF');
    }
  }

  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.h1}>Customer Report</h1>
        <p className={ui.subtitle}>Every order with its customer and courier details</p>
      </div>

      <div className={cn(ui.card, 'p-[18px]')}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-[10px] mb-3">
          <input className={ui.input} placeholder="Customer Name" value={filters.customerName} onChange={(e) => setFilters((f) => ({ ...f, customerName: e.target.value }))} />
          <input className={ui.input} placeholder="Order No" value={filters.orderNumber} onChange={(e) => setFilters((f) => ({ ...f, orderNumber: e.target.value }))} />
          <input className={ui.input} type="date" value={filters.fromDate} onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))} />
          <input className={ui.input} type="date" value={filters.toDate} onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))} />
        </div>
        <div className="flex gap-[10px]">
          <button className={ui.primaryButton} onClick={() => { setPage(1); setApplied({ ...filters }); }}>Search</button>
          <button className={ui.secondaryButton} onClick={() => { setFilters(EMPTY_FILTERS); setApplied({}); setPage(1); }}>Cancel</button>
        </div>
      </div>

      <div className={ui.card}>
        <div className={ui.tableWrap}>
          <table className={cn(ui.table, 'min-w-[920px]')}>
            <thead>
              <tr>
                <th className={ui.th}>Order No</th>
                <th className={ui.th}>Order Date</th>
                <th className={ui.th}>Customer Name</th>
                <th className={ui.th}>Email</th>
                <th className={ui.th}>Mobile</th>
                <th className={ui.th}>Payment Status</th>
                <th className={ui.th}>Courier Name</th>
                <th className={ui.th}>Docket No</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={9} className={ui.emptyRow}>No orders found.</td></tr>
              ) : (
                pageItems.map((r) => (
                  <tr key={r.id}>
                    <td className={ui.td}>{r.orderNumber}</td>
                    <td className={ui.td}>{fmtDate(r.orderDate)}</td>
                    <td className={ui.td}>{r.customerName}</td>
                    <td className={ui.td}>{r.email}</td>
                    <td className={ui.td}>{r.mobile}</td>
                    <td className={ui.td}>{r.paymentStatus}{r.dispatchStatus === 2 && <span className={cn(ui.badge(false), 'ml-2')}>Cancelled</span>}</td>
                    <td className={ui.td}>{r.courierName || '-'}</td>
                    <td className={ui.td}>{r.docketNumber || '-'}</td>
                    <td className={cn(ui.td, 'text-right')}>
                      <div className="inline-flex gap-2">
                        <button className={ui.iconButton} title="View order detail" onClick={() => setDetailOrderId(r.id)}>👁 Detail</button>
                        <button className={ui.iconButton} onClick={() => handlePdf(r)}>PDF</button>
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

      {detailOrderId && <OrderDetailModal orderId={detailOrderId} onClose={() => setDetailOrderId(null)} />}
    </div>
  );
}
