'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import { paginate, usePageSize } from '@/lib/pagination';
import type { Attribute } from '@/lib/types';

interface AttributeForm {
  name: string;
  displayAs: 'image' | 'text';
}

const EMPTY_FORM: AttributeForm = { name: '', displayAs: 'text' };

export default function AttributeMasterPage() {
  const { token } = useAuth();
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = usePageSize();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Attribute | null>(null); // null = create, object = edit
  const [form, setForm] = useState<AttributeForm>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setListError('');
    try {
      const res = await api.listAttributes(token as string);
      setAttributes(res.data.attributes);
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Failed to load attributes');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(attr: Attribute) {
    setEditing(attr);
    setForm({ name: attr.name, displayAs: attr.display_as });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = form;
      if (editing) {
        await api.updateAttribute(token as string, editing.id, payload);
      } else {
        await api.createAttribute(token as string, payload);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(attr: Attribute) {
    if (!window.confirm(`Delete attribute "${attr.name}"?`)) return;
    try {
      await api.deleteAttribute(token as string, attr.id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(attributes, page, pageSize);

  return (
    <div className={ui.page}>
      <div className={ui.headerRow}>
        <div>
          <h1 className={ui.h1}>Attribute Master</h1>
          <p className={ui.subtitle}>Product attributes such as Color or Size, and how their values display</p>
        </div>
        <button className={ui.primaryButton} onClick={openCreate}>+ Add Attribute</button>
      </div>

      {listError && <p className={ui.error}>{listError}</p>}


      <div className={ui.card}>
        <table className={ui.table}>
          <thead>
            <tr>
              <th className={ui.th}>Name</th>
              <th className={ui.th}>Display As</th>
              <th className={cn(ui.th, 'text-right')}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={3} className={ui.emptyRow}>Loading…</td></tr>
            ) : attributes.length === 0 ? (
              <tr><td colSpan={3} className={ui.emptyRow}>No attributes yet — add your first one above.</td></tr>
            ) : (
              pageItems.map((attr) => (
                <tr key={attr.id}>
                  <td className={ui.td}>{attr.name}</td>
                  <td className={ui.td}>
                    <span className={ui.badge(attr.display_as === 'image')}>{attr.display_as}</span>
                  </td>
                  <td className={cn(ui.td, 'text-right')}>
                    <div className="inline-flex gap-2">
                      <button className={ui.iconButton} onClick={() => openEdit(attr)}>Edit</button>
                      <button className={ui.dangerButton} onClick={() => handleDelete(attr)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <Pagination page={safePage} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPageChange={setPage} />
      </div>

      {modalOpen && (
        <Modal title={editing ? 'Edit Attribute' : 'Add Attribute'} onClose={() => setModalOpen(false)}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="attr-name">Name</label>
              <input
                id="attr-name"
                className={ui.input}
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Color"
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="attr-display">Display As</label>
              <select
                id="attr-display"
                className={ui.select}
                value={form.displayAs}
                onChange={(e) => setForm((f) => ({ ...f, displayAs: e.target.value as 'image' | 'text' }))}
              >
                <option value="text">Text</option>
                <option value="image">Image</option>
              </select>
            </div>

            <div className={ui.modalActions}>
              <button type="button" className={ui.secondaryButton} onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className={ui.primaryButton} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Add Attribute'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
