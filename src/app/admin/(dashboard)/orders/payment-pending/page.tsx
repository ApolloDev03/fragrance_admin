'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import { addressLines } from '@/lib/orderAddress';
import { alertSuccess, alertError, confirmAction } from '@/lib/alerts';
import type { AdminOrder } from '@/lib/types';

interface PendingFilters {
  customerName: string;
  orderNumber: string;
}

const EMPTY_FILTERS: PendingFilters = { customerName: '', orderNumber: '' };

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// v8: orders whose payment was never confirmed through the storefront's own
// Razorpay verify step (an abandoned Razorpay attempt, or a bank-transfer /
// COD order being tracked manually). An admin who has actually received the
// payment moves it here into the normal dispatch pipeline — see
// order.controller.js's moveToPending for exactly what that does to stock.
export default function PaymentPendingPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<PendingFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Partial<PendingFilters>>({});
  const [page, setPage] = useState(1);
  const [view, setView] = useState<'pending' | 'failed'>('pending'); // v20: second tab lists failed payments (view only)
  const pageSize = usePageSize();

  async function load() {
    setLoading(true);
    try {
      const res = await api.listPendingPaymentOrders(token as string, { ...appliedFilters, status: view });
      setOrders(res.data.orders);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, appliedFilters, view]);

  async function handleMoveToPending(order: AdminOrder) {
    const ok = await confirmAction(
      `Move order ${order.order_number} to Pending Order? This confirms payment was received and reserves stock for its items.`,
      'Move to Pending Order'
    );
    if (!ok) return;
    try {
      await api.moveOrderToPending(token as string, order.id);
      await load();
      alertSuccess('Order moved to Pending Order');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to move order');
    }
  }

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(orders, page, pageSize);

  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.h1}>Payment Pending</h1>
        <p className={ui.subtitle}>Orders whose payment has not yet been confirmed — move them to Pending Order once payment is actually received</p>
      </div>

      <div className="flex gap-2 border-b border-border">
        {([['pending', 'Payment Pending'], ['failed', 'Payment Failed']] as const).map(([key, label]) => (
          <button
            key={key}
            data-testid={`payment-tab-${key}`}
            onClick={() => { setView(key); setPage(1); }}
            className={cn(
              'border-none cursor-pointer px-5 py-[10px] text-[13.5px] font-semibold rounded-t-lg',
              view === key ? 'bg-[#8a9a6b] text-white' : 'bg-transparent text-ink-700'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className={cn(ui.card, 'p-[18px]')}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-[10px] mb-3">
          <input className={ui.input} placeholder="Enter Customer Name" value={filters.customerName} onChange={(e) => setFilters((f) => ({ ...f, customerName: e.target.value }))} />
          <input className={ui.input} placeholder="Enter Order No" value={filters.orderNumber} onChange={(e) => setFilters((f) => ({ ...f, orderNumber: e.target.value }))} />
        </div>
        <div className="flex gap-[10px]">
          <button className={ui.primaryButton} onClick={() => { setPage(1); setAppliedFilters({ ...filters }); }}>Search</button>
          <button className={ui.secondaryButton} onClick={() => { setFilters(EMPTY_FILTERS); setAppliedFilters({}); setPage(1); }}>Cancel</button>
        </div>
      </div>

      {loading ? (
        <div className={ui.card}><div className={ui.emptyRow}>Loading…</div></div>
      ) : orders.length === 0 ? (
        <div className={ui.card}><div className={ui.emptyRow}>{view === 'failed' ? 'No failed-payment orders.' : 'No payment-pending orders.'}</div></div>
      ) : (
        <div className="flex flex-col gap-4">
          {pageItems.map((order, idx) => (
            <div key={order.id} className={ui.card}>
              <div className={ui.tableWrap}>
                <table className={cn(ui.table, 'min-w-[760px]')}>
                  <thead>
                    <tr>
                      <th className={ui.th}>Sr.No</th>
                      <th className={ui.th}>Order No</th>
                      <th className={ui.th}>Order Date</th>
                      <th className={ui.th}>Customer Name</th>
                      <th className={ui.th}>Mobile</th>
                      <th className={ui.th}>Amount</th>
                      <th className={ui.th}>Payment Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className={ui.td}>{(safePage - 1) * pageSize + idx + 1}</td>
                      <td className={ui.td}>{order.order_number}</td>
                      <td className={ui.td}>{fmtDate(order.created_at)}</td>
                      <td className={ui.td}>{order.customer_name}</td>
                      <td className={ui.td}>{order.customer_phone}</td>
                      <td className={ui.td}>₹{order.total}</td>
                      <td className={ui.td}><span className={ui.badge(false)}>{order.status === 'failed_stock' ? 'failed (out of stock — refunded)' : order.status}</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-4 pt-1 pb-2 text-[13px]">
                <div data-testid="billing-address">
                  <strong>Billing Address</strong>
                  {addressLines(order, 'billing').map((l, i) => <div key={i}>{l}</div>)}
                </div>
                <div data-testid="shipping-address">
                  <strong>Shipping Address</strong>
                  {addressLines(order, 'shipping').map((l, i) => <div key={i}>{l}</div>)}
                </div>
              </div>

              <div className="pt-1 pb-3 px-4">
                <div className={ui.tableWrap}>
                  <table className={cn(ui.table, 'min-w-[500px]')}>
                    <thead>
                      <tr>
                        <th className={ui.th}>Product</th>
                        <th className={ui.th}>Qty</th>
                        <th className={ui.th}>Size</th>
                        <th className={ui.th}>Price</th>
                        <th className={ui.th}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => (
                        <tr key={item.id}>
                          <td className={ui.td}>{item.product_name}</td>
                          <td className={ui.td}>{item.qty}</td>
                          <td className={ui.td}>{item.size_label || '-'}</td>
                          <td className={ui.td}>₹{item.unit_price}</td>
                          <td className={ui.td}>₹{item.line_total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 px-4 pb-4">
                {view === 'pending' && (
                  <button className={ui.primaryButton} onClick={() => handleMoveToPending(order)}>Move to Pending Order</button>
                )}
              </div>
            </div>
          ))}
          <div className={ui.card}>
            <Pagination page={safePage} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPageChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
}
