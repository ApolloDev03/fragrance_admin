'use client';

import { useEffect, useState, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import { alertSuccess, alertError, confirmDelete } from '@/lib/alerts';
import type { OtherPage } from '@/lib/types';

const RichTextEditor = dynamic(() => import('@/components/RichTextEditor'), {
  ssr: false,
  loading: () => <div className={cn(ui.input, 'text-ink-400')}>Loading editor…</div>,
});

interface OtherPageForm {
  pageName: string;
  description: string;
}

export default function OtherPagesPage() {
  const { token } = useAuth();
  const [pages, setPages] = useState<OtherPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<OtherPage | null>(null);
  const [form, setForm] = useState<OtherPageForm>({ pageName: '', description: '' });
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listOtherPages(token as string);
      setPages(res.data.pages);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load pages');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const pageSize = usePageSize();

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(pages, page, pageSize);

  function openEdit(row: OtherPage) {
    setEditing(row);
    setForm({ pageName: row.page_name, description: row.description || '' });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await api.updateOtherPage(token as string, (editing as OtherPage).id, form);
      setModalOpen(false);
      await load();
      alertSuccess('Page updated');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: OtherPage) {
    const ok = await confirmDelete(`page "${row.page_name}"`);
    if (!ok) return;
    try {
      await api.deleteOtherPage(token as string, row.id);
      await load();
      alertSuccess('Page deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Other Pages</h1>
          <p className={ui.subtitle}>Static content pages — edit or delete only, seeded on the server</p>
        </div>
      </div>

      <div className={ui.card}>
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th className={ui.th}>Page Name</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={2} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={2} className={ui.emptyRow}>No pages found.</td></tr>
              ) : (
                pageItems.map((row) => (
                  <tr key={row.id}>
                    <td className={ui.td}>{row.page_name}</td>
                    <td className={cn(ui.td, 'text-right')}>
                      <div className="inline-flex gap-2">
                        <button className={ui.iconButton} onClick={() => openEdit(row)}>Edit</button>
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

      {modalOpen && (
        <Modal title={`Edit Page — ${editing?.page_name}`} onClose={() => setModalOpen(false)} maxWidth={640}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="page-name">Page Name</label>
              <input
                id="page-name" className={ui.input} required
                value={form.pageName}
                onChange={(e) => setForm((f) => ({ ...f, pageName: e.target.value }))}
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label}>Description</label>
              <RichTextEditor value={form.description} onChange={(html: string) => setForm((f) => ({ ...f, description: html }))} />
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
