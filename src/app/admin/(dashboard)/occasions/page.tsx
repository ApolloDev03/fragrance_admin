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
import type { Occasion } from '@/lib/types';

interface OccasionForm {
  sequenceNo: string;
  name: string;
  title: string;
}

const EMPTY_FORM: OccasionForm = { name: '', title: '', sequenceNo: '' };

export default function OccasionMasterPage() {
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Occasion | null>(null);
  const [form, setForm] = useState<OccasionForm>(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listOccasions(token as string);
      setOccasions(res.data.occasions);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load occasions');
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
    if (!q) return occasions;
    return occasions.filter((o) => o.name.toLowerCase().includes(q));
  }, [occasions, search]);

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

  function openEdit(row: Occasion) {
    setEditing(row);
    setForm({ name: row.name, title: row.title || '', sequenceNo: String(row.sequence_no) });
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
      fd.append('title', form.title);
      fd.append('sequenceNo', form.sequenceNo);
      if (photoFile) fd.append('photo', photoFile);

      if (editing) {
        await api.updateOccasion(token as string, editing.id, fd);
      } else {
        await api.createOccasion(token as string, fd);
      }
      setModalOpen(false);
      await load();
      alertSuccess(editing ? 'Occasion updated' : 'Occasion created');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: Occasion) {
    const ok = await confirmDelete(`occasion "${row.name}"`);
    if (!ok) return;
    try {
      await api.deleteOccasion(token as string, row.id);
      await load();
      alertSuccess('Occasion deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Occasion Master</h1>
          <p className={ui.subtitle}>Occasions (e.g. Wedding, Party) with a photo</p>
        </div>
        <button className={ui.primaryButton} onClick={openCreate}>+ Add Occasion</button>
      </div>

      <div className={ui.card}>
        <div className={ui.searchRow}>
          <input
            className={ui.searchInput}
            placeholder="Search by occasion name…"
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
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={4} className={ui.emptyRow}>{search ? 'No occasions match your search.' : 'No occasions yet — add your first one above.'}</td></tr>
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
        <Modal title={editing ? 'Edit Occasion' : 'Add Occasion'} onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="occ-name">Name</label>
              <input
                id="occ-name"
                className={ui.input}
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Wedding"
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="occ-title">Title</label>
              <input
                id="occ-title"
                className={ui.input}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Perfect for your big day"
              />
            </div>

            <SequenceField id="occ-seq" value={form.sequenceNo} onChange={(v) => setForm((f) => ({ ...f, sequenceNo: v }))} />

            <div className={ui.field}>
              <label className={ui.label} htmlFor="occ-photo">Photo {editing && '(leave empty to keep current)'}</label>
              <input id="occ-photo" ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} />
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
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Add Occasion'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
