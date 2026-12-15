'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { alertError } from '@/lib/alerts';
import Modal from './Modal';
import type { AdminOrder } from '@/lib/types';
import { addressLines } from '@/lib/orderAddress';

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// Shared "eye icon" order-detail view used by both report pages (and
// anywhere else that just needs to show one order read-only, without the
// dispatch/cancel/mobile actions Order Management's own cards have).
export default function OrderDetailModal({ orderId, onClose }: { orderId: number; onClose: () => void }) {
  const { token } = useAuth();
  const [order, setOrder] = useState<AdminOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api.getOrder(token as string, orderId)
      .then((res) => { if (!cancelled) setOrder(res.data.order); })
      .catch((err) => { if (!cancelled) alertError(err instanceof Error ? err.message : 'Failed to load order'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token, orderId]);

  return (
    <Modal title={order ? `Order Detail — ${order.order_number}` : 'Order Detail'} onClose={onClose} maxWidth={680}>
      {loading ? (
        <p className="text-[13.5px] text-ink-400">Loading…</p>
      ) : !order ? (
        <p className="text-[13.5px] text-ink-400">Order not found.</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-[10px] mb-4 text-[13.5px]">
            <div><strong>Order Date:</strong> {fmtDate(order.created_at)}</div>
            <div><strong>Payment Status:</strong> {order.status}</div>
            <div><strong>Customer:</strong> {order.customer_name}</div>
            <div><strong>Mobile:</strong> {order.customer_phone}</div>
            <div><strong>Email:</strong> {order.customer_email}</div>
            <div><strong>Amount:</strong> ₹{order.total}</div>
            <div><strong>Courier:</strong> {order.courier_name || '-'}</div>
            <div><strong>Docket No:</strong> {order.docket_number || '-'}</div>
            <div data-testid="billing-address">
              <strong>Billing Address:</strong>
              {addressLines(order, 'billing').map((l, i) => <div key={i}>{l}</div>)}
            </div>
            <div data-testid="shipping-address">
              <strong>Shipping Address:</strong>
              {addressLines(order, 'shipping').map((l, i) => <div key={i}>{l}</div>)}
            </div>
            {order.order_note && <div className="col-span-2"><strong>Order Note:</strong> {order.order_note}</div>}
          </div>

          <div className={ui.tableWrap}>
            <table className={`${ui.table} min-w-[440px]`}>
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
        </>
      )}

      <div className={ui.modalActions}>
        <button type="button" className={ui.secondaryButton} onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}
