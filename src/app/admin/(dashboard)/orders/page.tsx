'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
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

// v20: shipment_status values written by the Shiprocket tracking webhook -> label + badge colour
const SHIPMENT_LABELS: Record<string, string> = {
  created: 'Created in Shiprocket', ready_to_ship: 'Ready to ship', awb_assigned: 'AWB assigned', label_generated: 'Label generated',
  pickup_scheduled: 'Pickup scheduled', out_for_pickup: 'Out for pickup', pickup_exception: 'Pickup exception', picked_up: 'Picked up',
  shipped: 'Shipped', in_transit: 'In transit', out_for_delivery: 'Out for delivery', delivered: 'Delivered', undelivered: 'Undelivered',
  delayed: 'Delayed', cancelled: 'Cancelled', cancellation_requested: 'Cancellation requested', rto_initiated: 'RTO initiated',
  rto_in_transit: 'RTO in transit', rto_delivered: 'RTO delivered', lost: 'Lost', damaged: 'Damaged', destroyed: 'Destroyed',
};
function shipmentLabel(s: string) {
  return SHIPMENT_LABELS[s] || s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
}
function shipmentBadgeClass(s: string) {
  if (s === 'delivered') return 'bg-[#ecfdf5] text-[#0f766e]';
  if (['cancelled', 'rto_initiated', 'rto_in_transit', 'rto_delivered', 'lost', 'damaged', 'destroyed', 'undelivered', 'pickup_exception'].includes(s)) return 'bg-danger-bg text-danger';
  return 'bg-[#fef9c3] text-[#854d0e]';
}
function ShipmentBadge({ order }: { order: AdminOrder }) {
  if (!order.shipment_status) return <>{order.shiprocket_order_id ? <span className="text-ink-400">Sent — waiting</span> : '-'}</>;
  return (
    <span data-testid="shipment-status" className={cn('inline-block text-[11px] font-semibold px-[10px] py-[3px] rounded-full', shipmentBadgeClass(order.shipment_status))}>
      {shipmentLabel(order.shipment_status)}
    </span>
  );
}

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
  const [shiprocketTarget, setShiprocketTarget] = useState<AdminOrder | null>(null); // v20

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
      const res = await api.cancelOrder(token as string, order.id);
      await load();
      alertSuccess(res.message || 'Order cancelled and stock restored');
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
              onShiprocketClick={() => setShiprocketTarget(order)}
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

      {shiprocketTarget && (
        <ShiprocketModal
          order={shiprocketTarget}
          onClose={() => setShiprocketTarget(null)}
          onSent={async () => { setShiprocketTarget(null); await load(); }}
          onFailed={async () => { await load(); }}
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
  onShiprocketClick: () => void;
}

function OrderCard({ index, order, tab, onDispatchClick, onCancelClick, onPdfClick, onMobileClick, onShiprocketClick }: OrderCardProps) {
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
              <th className={ui.th}>Shipment Status</th>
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
              <td className={ui.td}><ShipmentBadge order={order} /></td>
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

      {(order.shiprocket_order_id || order.shiprocket_error) && (
        <div className="mx-4 mb-2 rounded-lg border border-border bg-[#fbf9f2] px-3 py-2 text-[12.5px] leading-relaxed" data-testid="shiprocket-info">
          <strong>Shiprocket</strong>
          {order.shiprocket_order_id && <span> · Order ID {order.shiprocket_order_id}</span>}
          {order.shiprocket_shipment_id && <span> · Shipment {order.shiprocket_shipment_id}</span>}
          {order.shiprocket_awb && <span> · AWB <b>{order.shiprocket_awb}</b></span>}
          {order.shiprocket_courier && <span> · {order.shiprocket_courier}</span>}
          {order.shiprocket_status && order.shiprocket_status !== 'SENDING' && <span> · Last status: {order.shiprocket_status}</span>}
          {order.shiprocket_tracking_url && (
            <span> · <a href={order.shiprocket_tracking_url} target="_blank" rel="noreferrer" className="text-gold-700 underline">Track shipment</a></span>
          )}
          {!order.shiprocket_order_id && order.shiprocket_error && (
            <div className="text-danger mt-1" data-testid="shiprocket-error">Last attempt failed: {order.shiprocket_error}</div>
          )}
          {order.shiprocket_order_id && !order.shiprocket_awb && tab === 0 && (
            <div className="text-ink-400 mt-1">Choose the courier in the Shiprocket panel — the AWB appears here automatically and the order moves to Dispatched.</div>
          )}
        </div>
      )}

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
            {!order.shiprocket_order_id && (
              <button className={ui.secondaryButton} onClick={onShiprocketClick} data-testid="send-shiprocket">
                {order.shiprocket_error ? 'Retry Shiprocket' : 'Send to Shiprocket'}
              </button>
            )}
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

interface ShiprocketModalProps {
  order: AdminOrder;
  onClose: () => void;
  onSent: () => void;
  onFailed: () => void;
}

// v20: asks for the parcel weight / size (pre-filled from Configuration) and creates the order in Shiprocket.
function ShiprocketModal({ order, onClose, onSent, onFailed }: ShiprocketModalProps) {
  const { token } = useAuth();
  const [dims, setDims] = useState({ weight: '0.5', length: '10', breadth: '10', height: '10' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const edited = useRef(false); // once the admin typed a value, the late-arriving defaults must not overwrite it

  useEffect(() => {
    if (!token) return;
    api.getShiprocketSettings(token)
      .then((res) => {
        const s = res.data.shiprocket;
        if (edited.current) return;
        setDims({ weight: String(s.weight), length: String(s.length), breadth: String(s.breadth), height: String(s.height) });
      })
      .catch(() => {});
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await api.sendOrderToShiprocket(token as string, order.id, {
        weight: Number(dims.weight), length: Number(dims.length), breadth: Number(dims.breadth), height: Number(dims.height),
      });
      alertSuccess(res.message || 'Order sent to Shiprocket');
      onSent();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send order to Shiprocket');
      onFailed();
    } finally {
      setSaving(false);
    }
  }

  const field = (key: 'weight' | 'length' | 'breadth' | 'height', label: string) => (
    <div className={ui.field} key={key}>
      <label className={ui.label} htmlFor={`sr-order-${key}`}>{label}</label>
      <input id={`sr-order-${key}`} type="number" step="any" min="0.01" required className={ui.input} value={dims[key]} onChange={(e) => { edited.current = true; setDims((d) => ({ ...d, [key]: e.target.value })); }} />
    </div>
  );

  return (
    <Modal title={`Send to Shiprocket — ${order.order_number}`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <p className="text-[12.5px] text-ink-400 mt-0 mb-4 leading-relaxed">
          Creates this paid (prepaid) order in your Shiprocket account. Then choose the courier in the Shiprocket panel — the AWB and
          shipment status come back here by themselves and the order moves to Dispatched.
        </p>
        <div className="grid grid-cols-2 gap-3">
          {field('weight', 'Weight (kg)')}
          {field('length', 'Length (cm)')}
          {field('breadth', 'Breadth (cm)')}
          {field('height', 'Height (cm)')}
        </div>
        {error && <p role="alert" data-testid="shiprocket-modal-error" className={ui.error}>{error}</p>}
        <div className={ui.modalActions}>
          <button type="button" className={ui.secondaryButton} onClick={onClose}>Close</button>
          <button type="submit" className={ui.primaryButton} disabled={saving} data-testid="shiprocket-submit">{saving ? 'Sending…' : 'Send to Shiprocket'}</button>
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
