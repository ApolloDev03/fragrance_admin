'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import { addressLines } from '@/lib/orderAddress';
import { alertSuccess, alertError, confirmAction } from '@/lib/alerts';
import type { AdminOrder, Courier } from '@/lib/types';

type DispatchTab = 0 | 1 | 2;

interface OrderFilters {
  customerName: string;
  orderNumber: string;
  fromDate: string;
  toDate: string;
}

const TABS: { status: DispatchTab; label: string }[] = [
  { status: 0, label: 'Pending Order' },
  { status: 1, label: 'Dispatched Order' },
  { status: 2, label: 'Cancel Order' },
];

const EMPTY_FILTERS: OrderFilters = { customerName: '', orderNumber: '', fromDate: '', toDate: '' };

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export default function OrderManagementPage() {
  const { token } = useAuth();
  const [tab, setTab] = useState<DispatchTab>(0);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = usePageSize();

  const [filters, setFilters] = useState<OrderFilters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<Partial<OrderFilters>>({});

  const [dispatchTarget, setDispatchTarget] = useState<AdminOrder | null>(null);
  const [mobileTarget, setMobileTarget] = useState<AdminOrder | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listOrders(token as string, { dispatchStatus: tab, ...appliedFilters });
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
  }, [token, tab, appliedFilters]);

  useEffect(() => {
    if (!token) return;
    api.listCouriers(token).then((res) => setCouriers(res.data.couriers)).catch(() => {});
  }, [token]);

  function handleSearch() {
    setPage(1);
    setAppliedFilters({ ...filters });
  }
  function handleCancelFilters() {
    setPage(1);
    setFilters(EMPTY_FILTERS);
    setAppliedFilters({});
  }

  async function handleCancelOrder(order: AdminOrder) {
    const ok = await confirmAction(
      `Cancel order ${order.order_number}? All ${order.items.reduce((s, i) => s + i.qty, 0)} unit(s) will be added back to stock.`,
      'Cancel Order'
    );
    if (!ok) return;
    try {
      await api.cancelOrder(token as string, order.id);
      await load();
      alertSuccess('Order cancelled and stock restored');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to cancel order');
    }
  }

  async function handleOrderPdf(order: AdminOrder) {
    try {
      await api.openOrderPdf(token as string, order.id);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to open PDF');
    }
  }

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(orders, page, pageSize);

  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.h1}>Order Management</h1>
        <p className={ui.subtitle}>Paid orders, grouped by dispatch status</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border">
        {TABS.map((t) => (
          <button
            key={t.status}
            onClick={() => { setTab(t.status); setPage(1); }}
            className={cn(
              'border-none cursor-pointer px-5 py-[10px] text-[13.5px] font-semibold rounded-t-lg',
              tab === t.status ? 'bg-[#8a9a6b] text-white' : 'bg-transparent text-ink-700'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className={cn(ui.card, 'p-[18px]')}>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-[10px] mb-3">
          <input className={ui.input} placeholder="Enter Customer Name" value={filters.customerName} onChange={(e) => setFilters((f) => ({ ...f, customerName: e.target.value }))} />
          <input className={ui.input} placeholder="Enter Order No" value={filters.orderNumber} onChange={(e) => setFilters((f) => ({ ...f, orderNumber: e.target.value }))} />
          <input className={ui.input} type="date" placeholder="Enter From Date" value={filters.fromDate} onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))} />
          <input className={ui.input} type="date" placeholder="Enter To Date" value={filters.toDate} onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))} />
        </div>
        <div className="flex gap-[10px]">
          <button className={ui.primaryButton} onClick={handleSearch}>Search</button>
          <button className={ui.secondaryButton} onClick={handleCancelFilters}>Cancel</button>
        </div>
      </div>

      {/* Orders */}
      {loading ? (
        <div className={ui.card}><div className={ui.emptyRow}>Loading…</div></div>
      ) : orders.length === 0 ? (
        <div className={ui.card}><div className={ui.emptyRow}>No orders in this tab.</div></div>
      ) : (
        <div className="flex flex-col gap-4">
          {pageItems.map((order, idx) => (
            <OrderCard
              key={order.id}
              index={(safePage - 1) * pageSize + idx + 1}
              order={order}
              tab={tab}
              onDispatchClick={() => setDispatchTarget(order)}
              onCancelClick={() => handleCancelOrder(order)}
              onPdfClick={() => handleOrderPdf(order)}
              onMobileClick={() => setMobileTarget(order)}
            />
          ))}
          <div className={ui.card}>
            <Pagination page={safePage} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPageChange={setPage} />
          </div>
        </div>
      )}

      {dispatchTarget && (
        <DispatchModal
          order={dispatchTarget}
          couriers={couriers}
          onClose={() => setDispatchTarget(null)}
          onDispatched={async () => { setDispatchTarget(null); await load(); }}
        />
      )}

      {mobileTarget && (
        <MobileModal
          order={mobileTarget}
          onClose={() => setMobileTarget(null)}
          onUpdated={async () => { setMobileTarget(null); await load(); }}
        />
      )}
    </div>
  );
}

interface OrderCardProps {
  index: number;
  order: AdminOrder;
  tab: DispatchTab;
  onDispatchClick: () => void;
  onCancelClick: () => void;
  onPdfClick: () => void;
  onMobileClick: () => void;
}

function OrderCard({ index, order, tab, onDispatchClick, onCancelClick, onPdfClick, onMobileClick }: OrderCardProps) {
  return (
    <div className={ui.card}>
      <div className={ui.tableWrap}>
        <table className={cn(ui.table, 'min-w-[760px]')}>
          <thead>
            <tr>
              <th className={ui.th}>Sr.No</th>
              <th className={ui.th}>Order No</th>
              <th className={ui.th}>Order Date</th>
              <th className={ui.th}>Customer Name</th>
              <th className={ui.th}>Mobile</th>
              <th className={ui.th}>Ship City</th>
              <th className={ui.th}>Ship State</th>
              <th className={ui.th}>Ship Pincode</th>
              <th className={ui.th}>Amount</th>
              <th className={ui.th}>Payment Status</th>
              {tab === 1 && <th className={ui.th}>Courier</th>}
              {tab === 1 && <th className={ui.th}>Docket No</th>}
              <th className={ui.th}>Order Note</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className={ui.td}>{index}</td>
              <td className={ui.td}>{order.order_number}</td>
              <td className={ui.td}>{fmtDate(order.created_at)}</td>
              <td className={ui.td}>{order.customer_name}</td>
              <td className={ui.td}>{order.customer_phone}</td>
              <td className={ui.td}>{order.shipping_city || '-'}</td>
              <td className={ui.td}>{order.shipping_state || '-'}</td>
              <td className={ui.td}>{order.shipping_pincode || '-'}</td>
              <td className={ui.td}>₹{order.total}</td>
              <td className={ui.td}><span className={ui.badge(true)}>Success</span></td>
              {tab === 1 && <td className={ui.td}>{order.courier_name || '-'}</td>}
              {tab === 1 && <td className={ui.td}>{order.docket_number || '-'}</td>}
              <td className={ui.td}>{order.order_note || '-'}</td>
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
        {tab === 0 && (
          <>
            <button className={ui.primaryButton} onClick={onDispatchClick}>Dispatch Order</button>
            <button className={ui.dangerButton} onClick={onCancelClick}>Cancel Order</button>
            <button className={ui.secondaryButton} onClick={onPdfClick}>Order PDF</button>
            <button className={ui.secondaryButton} onClick={onMobileClick}>Edit Mobile No</button>
          </>
        )}
        {tab === 1 && (
          <>
            <button className={ui.secondaryButton} onClick={onPdfClick}>Order PDF</button>
            <button className={ui.secondaryButton} onClick={onPdfClick}>Print Receipt</button>
            <button className={ui.secondaryButton} onClick={onMobileClick}>Edit Mobile No</button>
          </>
        )}
        {tab === 2 && (
          <button className={ui.secondaryButton} onClick={onPdfClick}>Order PDF</button>
        )}
      </div>
    </div>
  );
}

interface DispatchModalProps {
  order: AdminOrder;
  couriers: Courier[];
  onClose: () => void;
  onDispatched: () => void;
}

function DispatchModal({ order, couriers, onClose, onDispatched }: DispatchModalProps) {
  const { token } = useAuth();
  const [courierId, setCourierId] = useState('');
  const [docketNumber, setDocketNumber] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!courierId || !docketNumber.trim()) return;
    setSaving(true);
    try {
      const res = await api.dispatchOrder(token as string, order.id, Number(courierId), docketNumber.trim());
      alertSuccess(res.message || 'Order dispatched');
      onDispatched();
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to dispatch order');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Dispatch Order — ${order.order_number}`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="dispatch-courier">Courier</label>
          <select id="dispatch-courier" className={ui.select} required value={courierId} onChange={(e) => setCourierId(e.target.value)}>
            <option value="">Select a courier…</option>
            {couriers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="dispatch-docket">Docket Number</label>
          <input
            id="dispatch-docket" className={ui.input} required
            value={docketNumber}
            onChange={(e) => setDocketNumber(e.target.value)}
            placeholder="e.g. 1234567890"
          />
          <span className="text-[11.5px] text-ink-400">
            Used to build the courier&apos;s tracking link in the email sent to the customer.
          </span>
        </div>
        <div className={ui.modalActions}>
          <button type="button" className={ui.secondaryButton} onClick={onClose}>Cancel</button>
          <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Dispatching…' : 'Dispatch'}</button>
        </div>
      </form>
    </Modal>
  );
}

interface MobileModalProps {
  order: AdminOrder;
  onClose: () => void;
  onUpdated: () => void;
}

function MobileModal({ order, onClose, onUpdated }: MobileModalProps) {
  const { token } = useAuth();
  const [phone, setPhone] = useState(order.customer_phone);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateOrderMobile(token as string, order.id, phone);
      alertSuccess('Mobile number updated');
      onUpdated();
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to update mobile number');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Edit Mobile No — ${order.order_number}`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className={ui.field}>
          <label className={ui.label} htmlFor="edit-mobile">Mobile Number</label>
          <input id="edit-mobile" className={ui.input} required value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className={ui.modalActions}>
          <button type="button" className={ui.secondaryButton} onClick={onClose}>Cancel</button>
          <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}
