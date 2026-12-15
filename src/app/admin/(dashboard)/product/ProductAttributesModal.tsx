'use client';

import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import Modal from '@/components/Modal';
import { alertSuccess, alertError, confirmDelete } from '@/lib/alerts';
import type { Attribute, Product, ProductAttributeRow } from '@/lib/types';

interface RowFormState {
  attributeId: number | string;
  sizeLabel: string;
  qty: string;
  price: string;
  cutPrice: string; // v10 — shown right after Price
}

const EMPTY_ROW: RowFormState = { attributeId: '', sizeLabel: '', qty: '', price: '', cutPrice: '' };

interface ProductAttributesModalProps {
  product: Product;
  attributeOptions: Attribute[];
  onClose: () => void;
}

export default function ProductAttributesModal({ product, attributeOptions, onClose }: ProductAttributesModalProps) {
  const { token } = useAuth();
  const [rows, setRows] = useState<ProductAttributeRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<number | 'new' | null>(null); // null while not editing; 'new' for the add row
  const [rowForm, setRowForm] = useState<RowFormState>(EMPTY_ROW);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listProductAttributes(token as string, product.id);
      setRows(res.data.attributes);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load product attributes');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startAdd() {
    setEditingId('new');
    setRowForm(EMPTY_ROW);
  }

  function startEdit(row: ProductAttributeRow) {
    setEditingId(row.id);
    setRowForm({ attributeId: row.attribute_id, sizeLabel: row.size_label || '', qty: String(row.qty), price: String(row.price), cutPrice: Number(row.cut_price) ? String(row.cut_price) : '' });
  }

  async function handleSaveRow(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...rowForm, attributeId: Number(rowForm.attributeId) };
      if (editingId === 'new') {
        await api.createProductAttribute(token as string, product.id, payload);
      } else if (editingId !== null) {
        await api.updateProductAttribute(token as string, product.id, editingId, payload);
      }
      setEditingId(null);
      await load();
      alertSuccess('Product attribute saved');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteRow(row: ProductAttributeRow) {
    const ok = await confirmDelete(`the "${row.attribute_name}" variant`);
    if (!ok) return;
    try {
      await api.deleteProductAttribute(token as string, product.id, row.id);
      await load();
      alertSuccess('Product attribute deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <Modal title={`Product Attributes — ${product.name}`} onClose={onClose} maxWidth={760}>
      <div className={ui.tableWrap}>
        <table className={cn(ui.table, 'min-w-[500px]')}>
          <thead>
            <tr>
              <th className={ui.th}>Attribute</th>
              <th className={ui.th}>Size</th>
              <th className={ui.th}>Qty</th>
              <th className={ui.th}>Price</th>
              <th className={ui.th}>Cut Price</th>
              <th className={cn(ui.th, 'text-right')}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className={ui.emptyRow}>Loading…</td></tr>
            ) : rows.length === 0 && editingId !== 'new' ? (
              <tr><td colSpan={6} className={ui.emptyRow}>No variants yet.</td></tr>
            ) : (
              rows.map((row) =>
                editingId === row.id ? (
                  <tr key={row.id}>
                    <td className={ui.td} colSpan={6}>
                      <VariantForm form={rowForm} setForm={setRowForm} options={attributeOptions} onSubmit={handleSaveRow} onCancel={() => setEditingId(null)} saving={saving} />
                    </td>
                  </tr>
                ) : (
                  <tr key={row.id}>
                    <td className={ui.td}>{row.attribute_name}</td>
                    <td className={ui.td}>{row.size_label || '—'}</td>
                    <td className={ui.td}>{row.qty}</td>
                    <td className={ui.td}>₹{row.price}</td>
                    <td className={ui.td}>{Number(row.cut_price) ? `₹${row.cut_price}` : '—'}</td>
                    <td className={cn(ui.td, 'text-right')}>
                      <div className="inline-flex gap-2">
                        <button className={ui.iconButton} onClick={() => startEdit(row)}>Edit</button>
                        <button className={ui.dangerButton} onClick={() => handleDeleteRow(row)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                )
              )
            )}
            {editingId === 'new' && (
              <tr>
                <td className={ui.td} colSpan={6}>
                  <VariantForm form={rowForm} setForm={setRowForm} options={attributeOptions} onSubmit={handleSaveRow} onCancel={() => setEditingId(null)} saving={saving} />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editingId === null && (
        <button type="button" className={cn(ui.secondaryButton, 'mt-[14px]')} onClick={startAdd}>
          + Add Variant
        </button>
      )}

      <div className={ui.modalActions}>
        <button type="button" className={ui.secondaryButton} onClick={onClose}>Close</button>
      </div>
    </Modal>
  );
}

function VariantForm({
  form,
  setForm,
  options,
  onSubmit,
  onCancel,
  saving,
}: {
  form: RowFormState;
  setForm: Dispatch<SetStateAction<RowFormState>>;
  options: Attribute[];
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
  saving: boolean;
}) {
  return (
    <form onSubmit={onSubmit} className="flex flex-wrap gap-[10px] items-end">
      <div className={cn(ui.field, 'mb-0 min-w-[140px]')}>
        <label className={ui.label}>Attribute</label>
        <select
          className={ui.select} required
          value={form.attributeId}
          onChange={(e) => setForm((f) => ({ ...f, attributeId: e.target.value }))}
        >
          <option value="">Select…</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </select>
      </div>
      <div className={cn(ui.field, 'mb-0 w-[110px]')}>
        <label className={ui.label}>Size</label>
        <input
          type="text" className={ui.input} placeholder="10ML, 1LITER"
          value={form.sizeLabel}
          onChange={(e) => setForm((f) => ({ ...f, sizeLabel: e.target.value }))}
        />
      </div>
      <div className={cn(ui.field, 'mb-0 w-[90px]')}>
        <label className={ui.label}>Qty</label>
        <input type="number" min="0" className={ui.input} required value={form.qty} onChange={(e) => setForm((f) => ({ ...f, qty: e.target.value }))} />
      </div>
      <div className={cn(ui.field, 'mb-0 w-[110px]')}>
        <label className={ui.label}>Price</label>
        <input type="number" min="0" step="0.01" className={ui.input} required value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} />
      </div>
      <div className={cn(ui.field, 'mb-0 w-[110px]')}>
        <label className={ui.label}>Cut Price</label>
        <input type="number" min="0" step="0.01" className={ui.input} placeholder="optional" value={form.cutPrice} onChange={(e) => setForm((f) => ({ ...f, cutPrice: e.target.value }))} />
      </div>
      <div className="flex gap-2">
        <button type="submit" className={ui.primaryButton} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        <button type="button" className={ui.secondaryButton} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
