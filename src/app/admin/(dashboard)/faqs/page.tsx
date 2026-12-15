'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Modal from '@/components/Modal';
import SequenceField from '@/components/SequenceField';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import { alertSuccess, alertError, confirmDelete } from '@/lib/alerts';
import type { Faq } from '@/lib/types';

const RichTextEditor = dynamic(() => import('@/components/RichTextEditor'), {
  ssr: false,
  loading: () => <div className={cn(ui.input, 'text-ink-400')}>Loading editor…</div>,
});

interface FaqForm {
  question: string;
  answer: string;
  sequenceNo: string;
}

const EMPTY_FORM: FaqForm = { question: '', answer: '', sequenceNo: '' };

// v10: FAQ Master — question + rich-text answer, listed in Sequence No order.
export default function FaqMasterPage() {
  const { token } = useAuth();

  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Faq | null>(null);
  const [form, setForm] = useState<FaqForm>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listFaqs(token as string);
      setFaqs(res.data.faqs);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load FAQs');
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
    if (!q) return faqs;
    return faqs.filter((f) => f.question.toLowerCase().includes(q));
  }, [faqs, search]);

  const pageSize = usePageSize();

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(filtered, page, pageSize);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(row: Faq) {
    setEditing(row);
    setForm({ question: row.question, answer: row.answer || '', sequenceNo: String(row.sequence_no) });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editing) {
        await api.updateFaq(token as string, editing.id, form);
      } else {
        await api.createFaq(token as string, form);
      }
      setModalOpen(false);
      await load();
      alertSuccess(editing ? 'FAQ updated' : 'FAQ created');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: Faq) {
    const ok = await confirmDelete(`FAQ "${row.question}"`);
    if (!ok) return;
    try {
      await api.deleteFaq(token as string, row.id);
      await load();
      alertSuccess('FAQ deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>FAQ Master</h1>
          <p className={ui.subtitle}>Frequently asked questions, shown in Sequence No order</p>
        </div>
        <button className={ui.primaryButton} onClick={openCreate}>+ Add FAQ</button>
      </div>

      <div className={ui.card}>
        <div className={ui.searchRow}>
          <input
            className={ui.searchInput}
            placeholder="Search by question…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th className={ui.th}>Seq</th>
                <th className={ui.th}>Question</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={3} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={3} className={ui.emptyRow}>{search ? 'No FAQs match your search.' : 'No FAQs yet — add your first one above.'}</td></tr>
              ) : (
                pageItems.map((row) => (
                  <tr key={row.id}>
                    <td className={ui.td}>{row.sequence_no}</td>
                    <td className={cn(ui.td, 'max-w-[520px]')}>{row.question}</td>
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
        <Modal title={editing ? 'Edit FAQ' : 'Add FAQ'} onClose={() => setModalOpen(false)} maxWidth={640}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="faq-question">Question</label>
              <input
                id="faq-question"
                className={ui.input}
                required
                value={form.question}
                onChange={(e) => setForm((f) => ({ ...f, question: e.target.value }))}
                placeholder="e.g. How long does delivery take?"
              />
            </div>

            <SequenceField id="faq-seq" value={form.sequenceNo} onChange={(v) => setForm((f) => ({ ...f, sequenceNo: v }))} />

            <div className={ui.field}>
              <label className={ui.label}>Answer</label>
              <RichTextEditor value={form.answer} onChange={(html: string) => setForm((f) => ({ ...f, answer: html }))} />
            </div>

            <div className={ui.modalActions}>
              <button type="button" className={ui.secondaryButton} onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className={ui.primaryButton} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Add FAQ'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
