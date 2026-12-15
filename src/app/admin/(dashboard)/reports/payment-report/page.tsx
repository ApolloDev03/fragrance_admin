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
import type { AdminOrder } from '@/lib/types';

interface DateFilters {
  fromDate: string;
  toDate: string;
}

const EMPTY_FILTERS: DateFilters = { fromDate: '', toDate: '' };

function fmtMoney(n: number | string) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function PaymentReportPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [grandTotal, setGrandTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<DateFilters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<Partial<DateFilters>>({});
  const [detailOrderId, setDetailOrderId] = useState<number | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await api.getPaymentReport(token as string, applied);
      setOrders(res.data.orders);
      setGrandTotal(res.data.grandTotal);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load payment report');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, applied]);

  const pageSize = usePageSize();

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(orders, page, pageSize);

  async function handlePdf(order: AdminOrder) {
    try {
      await api.openOrderPdf(token as string, order.id);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to open PDF');
    }
  }

  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.h1}>Payment Report</h1>
        <p className={ui.subtitle}>Every paid order&apos;s total (cancelled orders excluded), and the grand total across all of them</p>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
        <div className={cn(ui.card, 'px-5 py-[18px] flex flex-col gap-2')}>
          <span className="text-[12px] font-semibold text-ink-400 uppercase tracking-[0.04em]">Total Orders</span>
          <span className="text-[26px] font-bold text-ink-900">{loading ? '—' : orders.length}</span>
        </div>
        <div className={cn(ui.card, 'px-5 py-[18px] flex flex-col gap-2')}>
          <span className="text-[12px] font-semibold text-ink-400 uppercase tracking-[0.04em]">Grand Total</span>
          <span className="text-[26px] font-bold text-ink-900">{loading ? '—' : fmtMoney(grandTotal)}</span>
        </div>
      </div>

      <div className={cn(ui.card, 'p-[18px]')}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-[10px] mb-3">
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
          <table className={ui.table}>
            <thead>
              <tr>
                <th className={ui.th}>Order No</th>
                <th className={ui.th}>Order Date</th>
                <th className={ui.th}>Customer Name</th>
                <th className={ui.th}>Amount</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={5} className={ui.emptyRow}>No paid orders found.</td></tr>
              ) : (
                pageItems.map((o) => (
                  <tr key={o.id}>
                    <td className={ui.td}>{o.order_number}</td>
                    <td className={ui.td}>{fmtDate(o.created_at)}</td>
                    <td className={ui.td}>{o.customer_name}</td>
                    <td className={ui.td}>{fmtMoney(o.total)}</td>
                    <td className={cn(ui.td, 'text-right')}>
                      <div className="inline-flex gap-2">
                        <button className={ui.iconButton} title="View order detail" onClick={() => setDetailOrderId(o.id)}>👁 Detail</button>
                        <button className={ui.iconButton} onClick={() => handlePdf(o)}>PDF</button>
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
