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
import type { SeoSetting } from '@/lib/types';

const RichTextEditor = dynamic(() => import('@/components/RichTextEditor'), {
  ssr: false,
  loading: () => <div className={cn(ui.input, 'text-ink-400')}>Loading editor…</div>,
});

// The shared SeoSetting type (lib/types.ts) only lists the fields the API's
// list endpoint response shape documents; the server also returns/accepts
// `head` and `body` for this resource (same as the v8 admin page), so this
// page extends it locally rather than editing the shared type.
interface SeoSettingRow extends SeoSetting {
  head: string;
  body: string;
}

interface SeoForm {
  pageName: string;
  metaTitle: string;
  metaKeyword: string;
  metaDescription: string;
  head: string;
  body: string;
}

const EMPTY_FORM: SeoForm = { pageName: '', metaTitle: '', metaKeyword: '', metaDescription: '', head: '', body: '' };

export default function SeoSettingPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState<SeoSettingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SeoSettingRow | null>(null);
  const [form, setForm] = useState<SeoForm>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listSeoSettings(token as string);
      setRows(res.data.seoSettings as SeoSettingRow[]);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load SEO settings');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const pageSize = usePageSize();

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(rows, page, pageSize);

  function openEdit(row: SeoSettingRow) {
    setEditing(row);
    setForm({
      pageName: row.page_name || '',
      metaTitle: row.meta_title || '',
      metaKeyword: row.meta_keyword || '',
      metaDescription: row.meta_description || '',
      head: row.head || '',
      body: row.body || '',
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      // The API expects camelCase keys here (pageName/metaTitle/…), which
      // don't match the Partial<SeoSetting> (snake_case) param type —
      // same request/response naming split as the v8 JS client.
      await api.updateSeoSetting(token as string, (editing as SeoSettingRow).id, form);
      setModalOpen(false);
      await load();
      alertSuccess('SEO setting updated');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: SeoSettingRow) {
    const ok = await confirmDelete(`SEO setting for "${row.page_name}"`);
    if (!ok) return;
    try {
      await api.deleteSeoSetting(token as string, row.id);
      await load();
      alertSuccess('SEO setting deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>SEO Setting</h1>
          <p className={ui.subtitle}>Per-page meta tags and body content, seeded with 10 pages</p>
        </div>
      </div>

      <div className={ui.card}>
        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th className={ui.th}>Page Name</th>
                <th className={ui.th}>Meta Title</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={3} className={ui.emptyRow}>No SEO settings found.</td></tr>
              ) : (
                pageItems.map((row) => (
                  <tr key={row.id}>
                    <td className={ui.td}>{row.page_name}</td>
                    <td className={cn(ui.td, 'text-ink-400 max-w-[340px] overflow-hidden text-ellipsis whitespace-nowrap')}>
                      {row.meta_title}
                    </td>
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
        <Modal title={`Edit SEO — ${editing?.page_name}`} onClose={() => setModalOpen(false)} maxWidth={640}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="seo-page-name">Page Name</label>
              <input
                id="seo-page-name" className={ui.input} required
                value={form.pageName}
                onChange={(e) => setForm((f) => ({ ...f, pageName: e.target.value }))}
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="seo-meta-title">Meta Title</label>
              <input
                id="seo-meta-title" className={ui.input} required
                value={form.metaTitle}
                onChange={(e) => setForm((f) => ({ ...f, metaTitle: e.target.value }))}
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="seo-meta-keyword">Meta Keyword</label>
              <input
                id="seo-meta-keyword" className={ui.input}
                value={form.metaKeyword}
                onChange={(e) => setForm((f) => ({ ...f, metaKeyword: e.target.value }))}
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="seo-meta-description">Meta Description</label>
              <textarea
                id="seo-meta-description" className={ui.textarea}
                value={form.metaDescription}
                onChange={(e) => setForm((f) => ({ ...f, metaDescription: e.target.value }))}
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="seo-head">Head</label>
              <textarea
                id="seo-head" className={cn(ui.textarea, 'font-mono min-h-[70px]')}
                value={form.head}
                onChange={(e) => setForm((f) => ({ ...f, head: e.target.value }))}
                placeholder="Custom <head> tags, e.g. <meta ...> or <link ...>"
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label}>Body</label>
              <RichTextEditor value={form.body} onChange={(html: string) => setForm((f) => ({ ...f, body: html }))} />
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
