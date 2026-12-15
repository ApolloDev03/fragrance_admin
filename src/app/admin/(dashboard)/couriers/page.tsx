'use client';

import { useState, useEffect, type FormEvent } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import { alertSuccess, alertError, confirmDelete } from '@/lib/alerts';
import type { Courier } from '@/lib/types';

interface CourierForm {
  name: string;
  url: string;
}

export default function CourierMasterPage() {
  const { token } = useAuth();
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Courier | null>(null);
  const [form, setForm] = useState<CourierForm>({ name: '', url: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listCouriers(token as string);
      setCouriers(res.data.couriers);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load couriers');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const pageSize = usePageSize();

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(couriers, page, pageSize);

  function openEdit(courier: Courier) {
    setEditing(courier);
    setForm({ name: courier.name, url: courier.url });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.updateCourier(token as string, (editing as Courier).id, form);
      setModalOpen(false);
      await load();
      alertSuccess('Courier updated');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(courier: Courier) {
    const ok = await confirmDelete(`courier "${courier.name}"`);
    if (!ok) return;
    try {
      await api.deleteCourier(token as string, courier.id);
      await load();
      alertSuccess('Courier deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Courier Master</h1>
          <p className={ui.subtitle}>Seeded courier list — edit tracking URLs or remove one; no new couriers are added here</p>
        </div>
      </div>

      <div className={ui.card}>
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th className={ui.th}>Name</th>
                <th className={ui.th}>Tracking URL</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={3} className={ui.emptyRow}>No couriers found.</td></tr>
              ) : (
                pageItems.map((c) => (
                  <tr key={c.id}>
                    <td className={ui.td}>{c.name}</td>
                    <td className={cn(ui.td, 'text-ink-400 max-w-[380px] overflow-hidden text-ellipsis whitespace-nowrap')}>
                      {c.url}
                    </td>
                    <td className={cn(ui.td, 'text-right')}>
                      <div className="inline-flex gap-2">
                        <button className={ui.iconButton} onClick={() => openEdit(c)}>Edit</button>
                        <button className={ui.dangerButton} onClick={() => handleDelete(c)}>Delete</button>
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

      {modalOpen && (
        <Modal title="Edit Courier" onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="courier-name">Name</label>
              <input
                id="courier-name"
                className={ui.input}
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="courier-url">URL</label>
              <input
                id="courier-url"
                className={ui.input}
                required
                value={form.url}
                onChange={(e) => setForm((f) => ({ ...f, url: e.target.value }))}
                placeholder="https://…/{tracking_id}"
              />
            </div>

            <div className={ui.modalActions}>
              <button type="button" className={ui.secondaryButton} onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className={ui.primaryButton} disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
