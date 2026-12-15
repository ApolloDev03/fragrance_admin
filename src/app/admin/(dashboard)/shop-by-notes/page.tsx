'use client';

import { useEffect, useMemo, useState, useRef, type ChangeEvent, type FormEvent } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api, photoUrl } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Modal from '@/components/Modal';
import SequenceField from '@/components/SequenceField';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import { alertSuccess, alertError, confirmDelete } from '@/lib/alerts';
import type { ShopByNote } from '@/lib/types';

interface ShopByNoteForm {
  sequenceNo: string;
  name: string;
  subtitle: string;
  shortDescription: string;
}

const EMPTY_FORM: ShopByNoteForm = { name: '', subtitle: '', shortDescription: '', sequenceNo: '' };

export default function ShopByNotesMasterPage() {
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [rows, setRows] = useState<ShopByNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ShopByNote | null>(null);
  const [form, setForm] = useState<ShopByNoteForm>(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listShopByNotes(token as string);
      setRows(res.data.shopByNotes);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load Shop by Notes');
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
    if (!q) return rows;
    return rows.filter((r) => r.name.toLowerCase().includes(q));
  }, [rows, search]);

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

  function openEdit(row: ShopByNote) {
    setEditing(row);
    setForm({ name: row.name, subtitle: row.subtitle || '', shortDescription: row.short_description || '', sequenceNo: String(row.sequence_no) });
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
      fd.append('subtitle', form.subtitle || '');
      fd.append('shortDescription', form.shortDescription || '');
      fd.append('sequenceNo', form.sequenceNo);
      if (photoFile) fd.append('photo', photoFile);

      if (editing) {
        await api.updateShopByNote(token as string, editing.id, fd);
      } else {
        await api.createShopByNote(token as string, fd);
      }
      setModalOpen(false);
      await load();
      alertSuccess(editing ? 'Entry updated' : 'Entry created');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: ShopByNote) {
    const ok = await confirmDelete(`"${row.name}"`);
    if (!ok) return;
    try {
      await api.deleteShopByNote(token as string, row.id);
      await load();
      alertSuccess('Entry deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Shop by Notes</h1>
          <p className={ui.subtitle}>Fragrance notes (e.g. Woody, Floral) with a short description and photo</p>
        </div>
        <button className={ui.primaryButton} onClick={openCreate}>+ Add Entry</button>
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
                <th className={ui.th}>Short Description</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={5} className={ui.emptyRow}>{search ? 'No entries match your search.' : 'No entries yet — add your first one above.'}</td></tr>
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
                    <td className={cn(ui.td, 'max-w-[320px] overflow-hidden text-ellipsis whitespace-nowrap')}>
                      {row.short_description || '—'}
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
        <Modal title={editing ? 'Edit Entry' : 'Add Entry'} onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="sbn-name">Name</label>
              <input
                id="sbn-name"
                className={ui.input}
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Woody"
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="sbn-subtitle">Subtitle</label>
              <input
                id="sbn-subtitle"
                className={ui.input}
                value={form.subtitle}
                onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
                placeholder="e.g. Warm & earthy"
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="sbn-short-desc">Short Description</label>
              <textarea
                id="sbn-short-desc"
                className={ui.textarea}
                value={form.shortDescription}
                onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
              />
            </div>

            <SequenceField id="sbn-seq" value={form.sequenceNo} onChange={(v) => setForm((f) => ({ ...f, sequenceNo: v }))} />

            <div className={ui.field}>
              <label className={ui.label} htmlFor="sbn-photo">Photo {editing && '(leave empty to keep current)'}</label>
              <input id="sbn-photo" ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} />
              {(photoPreview || editing?.photo) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoPreview || (editing ? photoUrl(editing.photo) || undefined : undefined)}
                  alt="Preview"
                  className="w-16 h-16 rounded-lg object-cover border border-border bg-[#f4f4f2] mt-2"
                />
              )}
            </div>

            <div className={ui.modalActions}>
              <button type="button" className={ui.secondaryButton} onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className={ui.primaryButton} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Add Entry'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
