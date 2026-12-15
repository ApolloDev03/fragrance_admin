'use client';

import { useEffect, useMemo, useState, useRef, type ChangeEvent, type FormEvent } from 'react';
import dynamic from 'next/dynamic';
import { useAuth } from '@/lib/AuthContext';
import { api, photoUrl } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Modal from '@/components/Modal';
import SequenceField from '@/components/SequenceField';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import { alertSuccess, alertError, confirmDelete } from '@/lib/alerts';
import type { Testimonial } from '@/lib/types';

const RichTextEditor = dynamic(() => import('@/components/RichTextEditor'), {
  ssr: false,
  loading: () => <div className={cn(ui.input, 'text-ink-400')}>Loading editor…</div>,
});

interface TestimonialForm {
  sequenceNo: string;
  name: string;
  description: string;
  rating: string; // '1'..'5' — a <select>, so it travels as a string like the other fields
}

// New testimonials default to 5 stars; one saved before the rating field
// existed opens with it blank so the admin picks a real value instead of
// silently saving a made-up one.
const EMPTY_FORM: TestimonialForm = { name: '', description: '', rating: '5', sequenceNo: '' };

function stars(rating: number | null): string {
  if (!rating) return '—';
  return '★'.repeat(rating) + '☆'.repeat(5 - rating) + ` (${rating})`;
}

export default function TestimonialMasterPage() {
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [form, setForm] = useState<TestimonialForm>(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listTestimonials(token as string);
      setTestimonials(res.data.testimonials);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load testimonials');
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
    if (!q) return testimonials;
    return testimonials.filter((t) => t.name.toLowerCase().includes(q));
  }, [testimonials, search]);

  const pageSize = usePageSize();

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(filtered, page, pageSize);

  function resetPhotoState() {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    resetPhotoState();
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(row: Testimonial) {
    setEditing(row);
    setForm({ name: row.name, description: row.description || '', rating: row.rating ? String(row.rating) : '', sequenceNo: String(row.sequence_no) });
    resetPhotoState();
    setFormError('');
    setModalOpen(true);
  }

  function handlePhotoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('description', form.description || '');
      fd.append('rating', form.rating);
      fd.append('sequenceNo', form.sequenceNo);
      if (photoFile) fd.append('photo', photoFile);

      if (editing) {
        await api.updateTestimonial(token as string, editing.id, fd);
      } else {
        await api.createTestimonial(token as string, fd);
      }
      setModalOpen(false);
      await load();
      alertSuccess(editing ? 'Testimonial updated' : 'Testimonial created');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: Testimonial) {
    const ok = await confirmDelete(`testimonial "${row.name}"`);
    if (!ok) return;
    try {
      await api.deleteTestimonial(token as string, row.id);
      await load();
      alertSuccess('Testimonial deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Testimonial Master</h1>
          <p className={ui.subtitle}>Customer testimonials — photo is optional</p>
        </div>
        <button className={ui.primaryButton} onClick={openCreate}>+ Add Testimonial</button>
      </div>

      <div className={ui.card}>
        <div className={ui.searchRow}>
          <input
            className={ui.searchInput}
            placeholder="Search by name…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th className={ui.th}>Seq</th>
                <th className={ui.th}>Photo</th>
                <th className={ui.th}>Name</th>
                <th className={ui.th}>Rating</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={5} className={ui.emptyRow}>{search ? 'No testimonials match your search.' : 'No testimonials yet — add your first one above.'}</td></tr>
              ) : (
                pageItems.map((row) => (
                  <tr key={row.id}>
                    <td className={ui.td}>{row.sequence_no}</td>
                    <td className={ui.td}>
                      {row.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photoUrl(row.photo) || undefined} alt={row.name} className={ui.thumb} />
                      ) : (
                        <span className={ui.thumbPlaceholder}>N/A</span>
                      )}
                    </td>
                    <td className={ui.td}>{row.name}</td>
                    <td className={cn(ui.td, 'whitespace-nowrap text-gold-700')}>{stars(row.rating)}</td>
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
        <Modal title={editing ? 'Edit Testimonial' : 'Add Testimonial'} onClose={() => setModalOpen(false)} maxWidth={640}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="test-name">Name</label>
              <input
                id="test-name"
                className={ui.input}
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Priya Sharma"
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="test-rating">Rating</label>
              <select
                id="test-rating"
                className={ui.select}
                required
                value={form.rating}
                onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}
              >
                <option value="">Select rating…</option>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{'★'.repeat(n)}{'☆'.repeat(5 - n)} ({n})</option>
                ))}
              </select>
            </div>

            <SequenceField id="test-seq" value={form.sequenceNo} onChange={(v) => setForm((f) => ({ ...f, sequenceNo: v }))} />

            <div className={ui.field}>
              <label className={ui.label} htmlFor="test-photo">Photo (optional)</label>
              <input id="test-photo" ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} />
              {(photoPreview || editing?.photo) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoPreview || (editing ? photoUrl(editing.photo) || undefined : undefined)}
                  alt="Preview"
                  className="w-16 h-16 rounded-full object-cover border border-border bg-[#f4f4f2] mt-2"
                />
              )}
            </div>

            <div className={ui.field}>
              <label className={ui.label}>Description</label>
              <RichTextEditor value={form.description} onChange={(html: string) => setForm((f) => ({ ...f, description: html }))} />
            </div>

            <div className={ui.modalActions}>
              <button type="button" className={ui.secondaryButton} onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className={ui.primaryButton} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Add Testimonial'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
