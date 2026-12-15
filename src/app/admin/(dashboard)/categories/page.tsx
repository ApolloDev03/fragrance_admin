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
import type { Category } from '@/lib/types';

interface CategoryForm {
  sequenceNo: string;
  name: string;
  status: 'active' | 'inactive';
}

const EMPTY_FORM: CategoryForm = { name: '', status: 'active', sequenceNo: '' };

export default function CategoryMasterPage() {
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listCategories(token as string);
      setCategories(res.data.categories);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load categories');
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
    if (!q) return categories;
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, search]);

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

  function openEdit(cat: Category) {
    setEditing(cat);
    setForm({ name: cat.name, status: cat.status, sequenceNo: String(cat.sequence_no) });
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
      fd.append('status', form.status);
      fd.append('sequenceNo', form.sequenceNo);
      if (photoFile) fd.append('photo', photoFile);

      if (editing) {
        await api.updateCategory(token as string, editing.id, fd);
      } else {
        await api.createCategory(token as string, fd);
      }
      setModalOpen(false);
      await load();
      alertSuccess(editing ? 'Category updated' : 'Category created');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(cat: Category) {
    const ok = await confirmDelete(`category "${cat.name}"`);
    if (!ok) return;
    try {
      await api.deleteCategory(token as string, cat.id);
      await load();
      alertSuccess('Category deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Category Master</h1>
          <p className={ui.subtitle}>Product categories with a photo and active/inactive state</p>
        </div>
        <button className={ui.primaryButton} onClick={openCreate}>+ Add Category</button>
      </div>

      <div className={ui.card}>
        <div className={ui.searchRow}>
          <input
            className={ui.searchInput}
            placeholder="Search by category name…"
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
                <th className={ui.th}>Status</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={5} className={ui.emptyRow}>{search ? 'No categories match your search.' : 'No categories yet — add your first one above.'}</td></tr>
              ) : (
                pageItems.map((cat) => (
                  <tr key={cat.id}>
                    <td className={ui.td}>{cat.sequence_no}</td>
                    <td className={ui.td}>
                      {cat.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photoUrl(cat.photo) || undefined} alt={cat.name} className={ui.thumb} />
                      ) : (
                        <span className={ui.thumbPlaceholder}>N/A</span>
                      )}
                    </td>
                    <td className={ui.td}>{cat.name}</td>
                    <td className={ui.td}>
                      <span className={ui.badge(cat.status === 'active')}>{cat.status}</span>
                    </td>
                    <td className={cn(ui.td, 'text-right')}>
                      <div className="inline-flex gap-2">
                        <button className={ui.iconButton} onClick={() => openEdit(cat)}>Edit</button>
                        <button className={ui.dangerButton} onClick={() => handleDelete(cat)}>Delete</button>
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
        <Modal title={editing ? 'Edit Category' : 'Add Category'} onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="cat-name">Category Name</label>
              <input
                id="cat-name"
                className={ui.input}
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Perfumes"
              />
              {editing && <span className="text-[11.5px] text-ink-400">Slug: {editing.slug} (auto-generated, updates if you rename)</span>}
            </div>

            <SequenceField id="cat-seq" value={form.sequenceNo} onChange={(v) => setForm((f) => ({ ...f, sequenceNo: v }))} />

            <div className={ui.field}>
              <label className={ui.label} htmlFor="cat-photo">Photo {editing && '(leave empty to keep current)'}</label>
              <input id="cat-photo" ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoChange} />
              {(photoPreview || editing?.photo) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoPreview || (editing ? photoUrl(editing.photo) || undefined : undefined)}
                  alt="Preview"
                  className="w-16 h-16 rounded-lg object-cover border border-border bg-[#f4f4f2] mt-2"
                />
              )}
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="cat-status">Status</label>
              <select
                id="cat-status"
                className={ui.select}
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as 'active' | 'inactive' }))}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className={ui.modalActions}>
              <button type="button" className={ui.secondaryButton} onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className={ui.primaryButton} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Add Category'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
