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
import type { Banner } from '@/lib/types';

interface BannerForm {
  sequenceNo: string;
  title: string;
  subtitle: string;
  shortDescription: string;
}

const EMPTY_FORM: BannerForm = { title: '', subtitle: '', shortDescription: '', sequenceNo: '' };

export default function BannerMasterPage() {
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [form, setForm] = useState<BannerForm>(EMPTY_FORM);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listBanners(token as string);
      setBanners(res.data.banners);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load banners');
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
    if (!q) return banners;
    return banners.filter((b) => b.title.toLowerCase().includes(q));
  }, [banners, search]);

  const pageSize = usePageSize();

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(filtered, page, pageSize);

  function resetImageState() {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    resetImageState();
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(row: Banner) {
    setEditing(row);
    setForm({ title: row.title, subtitle: row.subtitle || '', shortDescription: row.short_description || '', sequenceNo: String(row.sequence_no) });
    resetImageState();
    setFormError('');
    setModalOpen(true);
  }

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    if (!editing && !imageFile) {
      setFormError('Banner image is required');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('subtitle', form.subtitle);
      fd.append('shortDescription', form.shortDescription);
      fd.append('sequenceNo', form.sequenceNo);
      if (imageFile) fd.append('banner_image', imageFile);

      if (editing) {
        await api.updateBanner(token as string, editing.id, fd);
      } else {
        await api.createBanner(token as string, fd);
      }
      setModalOpen(false);
      await load();
      alertSuccess(editing ? 'Banner updated' : 'Banner created');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: Banner) {
    const ok = await confirmDelete(`banner "${row.title}"`);
    if (!ok) return;
    try {
      await api.deleteBanner(token as string, row.id);
      await load();
      alertSuccess('Banner deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Banner</h1>
          <p className={ui.subtitle}>Homepage / promo banners with a title and image</p>
        </div>
        <button className={ui.primaryButton} onClick={openCreate}>+ Add Banner</button>
      </div>

      <div className={ui.card}>
        <div className={ui.searchRow}>
          <input
            className={ui.searchInput}
            placeholder="Search by banner title…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        <div className={ui.tableWrap}>
          <table className={ui.table}>
            <thead>
              <tr>
                <th className={ui.th}>Seq</th>
                <th className={ui.th}>Image</th>
                <th className={ui.th}>Title</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={4} className={ui.emptyRow}>{search ? 'No banners match your search.' : 'No banners yet — add your first one above.'}</td></tr>
              ) : (
                pageItems.map((row) => (
                  <tr key={row.id}>
                    <td className={ui.td}>{row.sequence_no}</td>
                    <td className={ui.td}>
                      {row.banner_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photoUrl(row.banner_image) || undefined} alt={row.title} className={ui.thumb} />
                      ) : (
                        <span className={ui.thumbPlaceholder}>N/A</span>
                      )}
                    </td>
                    <td className={ui.td}>{row.title}</td>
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
        <Modal title={editing ? 'Edit Banner' : 'Add Banner'} onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="banner-title">Title</label>
              <input
                id="banner-title"
                className={ui.input}
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Summer Sale"
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="banner-subtitle">Subtitle</label>
              <input
                id="banner-subtitle"
                className={ui.input}
                value={form.subtitle}
                onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
                placeholder="e.g. Up to 40% off"
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="banner-short-desc">Short Description</label>
              <textarea
                id="banner-short-desc"
                className={ui.textarea}
                value={form.shortDescription}
                onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
                placeholder=""
              />
            </div>

            <SequenceField id="banner-seq" value={form.sequenceNo} onChange={(v) => setForm((f) => ({ ...f, sequenceNo: v }))} />

            <div className={ui.field}>
              <label className={ui.label} htmlFor="banner-image">Banner Image {editing && '(leave empty to keep current)'}</label>
              <input id="banner-image" ref={fileInputRef} type="file" accept="image/*" onChange={handleImageChange} />
              {(imagePreview || editing?.banner_image) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imagePreview || (editing ? photoUrl(editing.banner_image) || undefined : undefined)}
                  alt="Preview"
                  className="w-[120px] h-16 rounded-lg object-cover border border-border bg-[#f4f4f2] mt-2"
                />
              )}
            </div>

            <div className={ui.modalActions}>
              <button type="button" className={ui.secondaryButton} onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className={ui.primaryButton} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Add Banner'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
