'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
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
import type { Product, ProductPhoto, Category, Subcategory, Attribute, Occasion, ShopByNote, Gender } from '@/lib/types';
import ProductAttributesModal from './ProductAttributesModal';
import ProductReviewsModal from './ProductReviewsModal';

const RichTextEditor = dynamic(() => import('@/components/RichTextEditor'), {
  ssr: false,
  loading: () => <div className={cn(ui.input, 'text-ink-400')}>Loading editor…</div>,
});

const MAX_PHOTOS = 5;

// v13: Rate (MRP) and Cut Price no longer exist on the product at all — price and cut
// price are set per variant in Product Attributes, and product listings show the
// lowest variant's values.
interface ProductFormState {
  categoryId: number | string;
  subcategoryId: number | string; // v18: optional — '' = no subcategory
  name: string;
  status: 'active' | 'inactive';
  isTrending: boolean;
  showOnHome: boolean; // v12 — "Show on Home Page" radio (Yes/No)
  isGiftProduct: boolean; // v19 — "Gift Product" checkbox; the next two fields only exist while it is ticked
  showHomeGift: boolean; // v19 — "Show Home Gift" (Home API `giftproduct`)
  giftInsideProduct: string; // v19 — "Gift inside product" (max 255 characters)
  shortDescription: string;
  longDescription: string;
  metaTitle: string;
  metaKeyword: string;
  metaDescription: string;
  head: string;
  body: string;
  occasionIds: number[];
  // v16: Shop by Notes are picked per group of the fragrance pyramid
  shopByNoteTopIds: number[];
  shopByNoteHeartIds: number[];
  shopByNoteBaseIds: number[];
  genderIds: number[];
  sequenceNo: string; // v10 — blank on create = last, blank on edit = unchanged
}

// v19: form fields that are checkboxes / radios — sent to the API as 'true' / 'false'
const BOOLEAN_KEYS = ['isTrending', 'showOnHome', 'isGiftProduct', 'showHomeGift'];

const EMPTY_FORM: ProductFormState = {
  categoryId: '', subcategoryId: '', name: '', status: 'active', isTrending: false, showOnHome: false,
  isGiftProduct: false, showHomeGift: false, giftInsideProduct: '',
  shortDescription: '', longDescription: '', metaTitle: '', metaKeyword: '',
  metaDescription: '', head: '', body: '',
  occasionIds: [], shopByNoteTopIds: [], shopByNoteHeartIds: [], shopByNoteBaseIds: [], genderIds: [], sequenceNo: '',
};

// v8: "unisex" is treated as covering both Men and Women, so once it's
// selected the other gender options are hidden (and cleared) rather than
// left selectable alongside it.
// v18: "layering" works the same way — it is a product type of its own, so it is chosen on its own.
const EXCLUSIVE_GENDER_NAMES = ['unisex', 'layering'];

// Fields that are arrays and need JSON-stringifying into the multipart form
// (see product.controller.js's parsePayload -> normalizeIds on the server).
const MULTISELECT_KEYS: string[] = ['occasionIds', 'shopByNoteTopIds', 'shopByNoteHeartIds', 'shopByNoteBaseIds', 'genderIds'];

type MultiSelectField = 'occasionIds' | 'shopByNoteTopIds' | 'shopByNoteHeartIds' | 'shopByNoteBaseIds' | 'genderIds';

const NOTE_GROUPS: { field: 'shopByNoteTopIds' | 'shopByNoteHeartIds' | 'shopByNoteBaseIds'; label: string }[] = [
  { field: 'shopByNoteTopIds', label: 'Top' },
  { field: 'shopByNoteHeartIds', label: 'Heart' },
  { field: 'shopByNoteBaseIds', label: 'Base' },
];

type NamedOption = { id: number; name: string };

function MultiCheckboxField({
  options,
  selectedIds,
  onToggle,
  getLabel = (o: NamedOption) => o.name,
  emptyText,
}: {
  options: NamedOption[];
  selectedIds: number[];
  onToggle: (id: number) => void;
  getLabel?: (o: NamedOption) => string;
  emptyText?: string;
}) {
  if (!options || options.length === 0) {
    return (
      <div className={ui.checkboxGrid}>
        <span className={ui.checkboxEmpty}>{emptyText || 'None available.'}</span>
      </div>
    );
  }
  return (
    <div className={ui.checkboxGrid}>
      {options.map((opt) => (
        <label key={opt.id} className={ui.checkboxItem}>
          <input type="checkbox" checked={selectedIds.includes(opt.id)} onChange={() => onToggle(opt.id)} />
          {getLabel(opt)}
        </label>
      ))}
    </div>
  );
}

export default function ProductMasterPage() {
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]); // v18
  const [attributes, setAttributes] = useState<Attribute[]>([]);
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [shopByNotes, setShopByNotes] = useState<ShopByNote[]>([]);
  const [genders, setGenders] = useState<Gender[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState(''); // v20 — Product Master search (name / category / subcategory)

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null); // full product detail (with photos) when editing
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [existingPhotos, setExistingPhotos] = useState<ProductPhoto[]>([]);
  const [newPhotoFiles, setNewPhotoFiles] = useState<File[]>([]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [attributesModalProduct, setAttributesModalProduct] = useState<Product | null>(null);
  const [reviewsModalProduct, setReviewsModalProduct] = useState<Product | null>(null); // v18

  async function loadAll() {
    setLoading(true);
    try {
      const [productsRes, categoriesRes, subcategoriesRes, attributesRes, occasionsRes, notesRes, gendersRes] = await Promise.all([
        api.listProducts(token as string),
        api.listCategories(token as string),
        api.listSubcategories(token as string),
        api.listAttributes(token as string),
        api.listOccasions(token as string),
        api.listShopByNotes(token as string),
        api.listGenders(token as string),
      ]);
      setProducts(productsRes.data.products);
      setCategories(categoriesRes.data.categories);
      setSubcategories(subcategoriesRes.data.subcategories);
      setAttributes(attributesRes.data.attributes);
      setOccasions(occasionsRes.data.occasions);
      setShopByNotes(notesRes.data.shopByNotes);
      setGenders(gendersRes.data.genders);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const pageSize = usePageSize();

  // v20: client-side search over the already loaded products — matches the product name, category or subcategory
  const searchTerm = search.trim().toLowerCase();
  const filteredProducts = searchTerm
    ? products.filter((p) =>
        [p.name, p.category_name, p.subcategory_name].some((v) => (v || '').toLowerCase().includes(searchTerm)))
    : products;

  const { pageItems, totalPages, totalItems, page: safePage } = paginate(filteredProducts, page, pageSize);
  const remainingPhotoSlots = MAX_PHOTOS - existingPhotos.length - newPhotoFiles.length;

  function resetPhotoState() {
    setExistingPhotos([]);
    setNewPhotoFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    resetPhotoState();
    setFormError('');
    setModalOpen(true);
  }

  async function openEdit(row: Product) {
    try {
      const res = await api.getProduct(token as string, row.id);
      const product = res.data.product;
      setEditing(product);
      setForm({
        categoryId: product.category_id,
        subcategoryId: product.subcategory_id ?? '',
        name: product.name,
        status: product.status,
        isTrending: product.is_trending,
        showOnHome: !!product.show_on_home,
        isGiftProduct: !!product.is_gift_product,
        showHomeGift: !!product.is_gift_product && !!product.show_home_gift,
        giftInsideProduct: product.is_gift_product ? (product.gift_inside_product || '') : '',
        shortDescription: product.short_description || '',
        longDescription: product.long_description || '',
        metaTitle: product.meta_title || '',
        metaKeyword: product.meta_keyword || '',
        metaDescription: product.meta_description || '',
        head: product.head || '',
        body: product.body || '',
        occasionIds: product.occasionIds || [],
        shopByNoteTopIds: product.shopByNoteTopIds || [],
        shopByNoteHeartIds: product.shopByNoteHeartIds || [],
        shopByNoteBaseIds: product.shopByNoteBaseIds || [],
        genderIds: product.genderIds || [],
        sequenceNo: String(product.sequence_no ?? ''),
      });
      setExistingPhotos(product.photos || []);
      setNewPhotoFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFormError('');
      setModalOpen(true);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load product');
    }
  }

  function handlePhotoInputChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    const allowed = files.slice(0, remainingPhotoSlots);
    if (files.length > allowed.length) {
      alertError(`You can add ${remainingPhotoSlots} more photo(s) at most (5 total per product)`);
    }
    setNewPhotoFiles((prev) => [...prev, ...allowed]);
    e.target.value = '';
  }

  function removeNewPhoto(index: number) {
    setNewPhotoFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function toggleMultiSelect(field: MultiSelectField, id: number) {
    setForm((f) => {
      const current = f[field];
      const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
      return { ...f, [field]: next };
    });
  }

  const exclusiveIds = genders.filter((g) => EXCLUSIVE_GENDER_NAMES.includes(g.name?.toLowerCase())).map((g) => g.id);
  const selectedExclusive = genders.find((g) => exclusiveIds.includes(g.id) && form.genderIds.includes(g.id));
  // While Unisex (or Layering) is selected, the other genders are hidden from the checkbox list
  // entirely (not just disabled) — Unisex already covers both, Layering stands on its own.
  const visibleGenderOptions = selectedExclusive ? genders.filter((g) => g.id === selectedExclusive.id) : genders;

  // v18: subcategories of the chosen category (the subcategory field is optional)
  const subcategoryOptions = subcategories.filter((s) => String(s.category_id) === String(form.categoryId));

  function toggleGender(id: number) {
    setForm((f) => {
      if (exclusiveIds.includes(id)) {
        // Selecting Unisex / Layering replaces whatever else was selected;
        // deselecting it just clears the field.
        const turningOn = !f.genderIds.includes(id);
        return { ...f, genderIds: turningOn ? [id] : [] };
      }
      const next = f.genderIds.includes(id) ? f.genderIds.filter((x) => x !== id) : [...f.genderIds, id];
      return { ...f, genderIds: next };
    });
  }

  async function removeExistingPhoto(photo: ProductPhoto) {
    const ok = await confirmDelete('this photo');
    if (!ok || !editing) return;
    try {
      await api.deleteProductPhoto(token as string, editing.id, photo.id);
      setExistingPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to delete photo');
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    if (!editing && existingPhotos.length + newPhotoFiles.length === 0) {
      setFormError('At least one product photo is required');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (MULTISELECT_KEYS.includes(key)) {
          fd.append(key, JSON.stringify(value || []));
        } else {
          fd.append(key, BOOLEAN_KEYS.includes(key) ? String(!!value) : String(value ?? ''));
        }
      });
      newPhotoFiles.forEach((file) => fd.append('photos', file));

      if (editing) {
        await api.updateProduct(token as string, editing.id, fd);
      } else {
        await api.createProduct(token as string, fd);
      }
      setModalOpen(false);
      await loadAll();
      alertSuccess(editing ? 'Product updated' : 'Product created');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: Product) {
    const ok = await confirmDelete(`product "${row.name}"`);
    if (!ok) return;
    try {
      await api.deleteProduct(token as string, row.id);
      await loadAll();
      alertSuccess('Product deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  async function handleToggleStatus(row: Product) {
    const nextStatus: 'active' | 'inactive' = row.status === 'active' ? 'inactive' : 'active';
    try {
      await api.updateProductStatus(token as string, row.id, nextStatus);
      setProducts((prev) => prev.map((p) => (p.id === row.id ? { ...p, status: nextStatus } : p)));
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to update status');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Product Master</h1>
          <p className={ui.subtitle}>Products with photos, pricing and per-variant attributes</p>
        </div>
        <button className={ui.primaryButton} onClick={openCreate}>+ Add Product</button>
      </div>

      <div className={ui.card}>
        <div className={ui.searchRow}>
          <input
            className={ui.searchInput}
            placeholder="Search by product name, category or subcategory…"
            value={search}
            data-testid="product-search"
            aria-label="Search products"
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          {searchTerm && (
            <span className="text-[12.5px] text-ink-400" data-testid="product-search-count">
              {filteredProducts.length} of {products.length} products
            </span>
          )}
        </div>
        <div className={ui.tableWrap}>
          <table className={cn(ui.table, 'min-w-[700px]')}>
            <thead>
              <tr>
                <th className={ui.th}>Seq</th>
                <th className={ui.th}>Photo</th>
                <th className={ui.th}>Name</th>
                <th className={ui.th}>Category</th>
                <th className={ui.th}>Subcategory</th>
                <th className={ui.th}>Trending</th>
                <th className={ui.th}>Gift</th>
                <th className={ui.th}>Status</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={9} className={ui.emptyRow}>{searchTerm ? 'No products match your search.' : 'No products yet — add your first one above.'}</td></tr>
              ) : (
                pageItems.map((p) => {
                  // List rows (GET /products) carry a precomputed `thumbnail`
                  // field, not a `photos` array (that's only on a single
                  // product detail fetch) — see ProductModel.findAll's LIST_SELECT.
                  const thumbnailPhoto = p.thumbnail ?? (p.photos && p.photos.length > 0 ? p.photos[0].photo : null);
                  return (
                    <tr key={p.id}>
                      <td className={ui.td}>{p.sequence_no}</td>
                      <td className={ui.td}>
                        {thumbnailPhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={photoUrl(thumbnailPhoto) || undefined} alt={p.name} className={ui.thumb} />
                        ) : (
                          <span className={ui.thumbPlaceholder}>N/A</span>
                        )}
                      </td>
                      <td className={ui.td}>{p.name}</td>
                      <td className={ui.td}>{p.category_name}</td>
                      <td className={ui.td}>{p.subcategory_name || '—'}</td>
                      <td className={ui.td}>{p.is_trending ? <span className={ui.badge(true)}>Trending</span> : '—'}</td>
                      <td className={ui.td} data-testid={`gift-cell-${p.id}`}>
                        {p.is_gift_product ? (
                          <span className="inline-flex flex-col gap-[2px] items-start">
                            <span className={ui.badge(true)}>Gift</span>
                            {p.show_home_gift ? <span className="text-[11px] text-gold-700">On home</span> : null}
                          </span>
                        ) : '—'}
                      </td>
                      <td className={ui.td}>
                        <button
                          onClick={() => handleToggleStatus(p)}
                          className={cn(ui.badge(p.status === 'active'), 'border-none cursor-pointer')}
                          title="Click to toggle"
                        >
                          {p.status}
                        </button>
                      </td>
                      <td className={cn(ui.td, 'text-right')}>
                        <div className="inline-flex gap-2 flex-wrap justify-end">
                          <button
                            className={cn(ui.iconButton, 'inline-flex items-center gap-1')}
                            onClick={() => setReviewsModalProduct(p)}
                            title="Customer reviews"
                            aria-label={`Reviews of ${p.name}`}
                            data-testid={`reviews-btn-${p.id}`}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.9L22 9.6l-5.4 4.7L18.2 22 12 18.3 5.8 22l1.6-7.7L2 9.6l7.1-.7L12 2z" /></svg>
                            Reviews
                          </button>
                          <button className={ui.iconButton} onClick={() => setAttributesModalProduct(p)}>Attributes</button>
                          <button className={ui.iconButton} onClick={() => openEdit(p)}>Edit</button>
                          <button className={ui.dangerButton} onClick={() => handleDelete(p)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={safePage} totalPages={totalPages} totalItems={totalItems} pageSize={pageSize} onPageChange={setPage} />
      </div>

      {modalOpen && (
        <Modal title={editing ? `Edit Product — ${editing.name}` : 'Add Product'} onClose={() => setModalOpen(false)} maxWidth={775}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className="flex gap-3">
              <div className={cn(ui.field, 'flex-1')}>
                <label className={ui.label} htmlFor="prod-category">Category</label>
                <select
                  id="prod-category" className={ui.select} required
                  value={form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value, subcategoryId: '' }))}
                >
                  <option value="">Select…</option>
                  {categories
                    .filter((c) => c.status === 'active' || c.id === editing?.category_id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
              </div>
              <div className={cn(ui.field, 'flex-1')}>
                <label className={ui.label} htmlFor="prod-subcategory">Subcategory (optional)</label>
                <select
                  id="prod-subcategory" className={ui.select}
                  value={form.subcategoryId}
                  disabled={!form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, subcategoryId: e.target.value }))}
                >
                  <option value="">{!form.categoryId ? 'Select a category first' : subcategoryOptions.length === 0 ? 'No subcategories for this category' : '— None —'}</option>
                  {subcategoryOptions.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className={cn(ui.field, 'flex-1')}>
                <label className={ui.label} htmlFor="prod-status">Status</label>
                <select
                  id="prod-status" className={ui.select}
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as 'active' | 'inactive' }))}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="prod-name">Product Name</label>
              <input
                id="prod-name" className={ui.input} required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Rose Attar 50ML"
              />
            </div>

            <SequenceField id="prod-seq" value={form.sequenceNo} onChange={(v) => setForm((f) => ({ ...f, sequenceNo: v }))} />

            <label className="flex items-center gap-2 text-[13px] text-ink-700 mb-4">
              <input
                type="checkbox"
                checked={form.isTrending}
                onChange={(e) => setForm((f) => ({ ...f, isTrending: e.target.checked }))}
              />
              Is Trending
            </label>

            {/* v19: Gift Product — Show Home Gift and Gift Inside Product are only shown (and saved) while this is ticked */}
            <label className="flex items-center gap-2 text-[13px] text-ink-700 mb-4">
              <input
                id="prod-gift-product"
                type="checkbox"
                checked={form.isGiftProduct}
                onChange={(e) => setForm((f) => (e.target.checked
                  ? { ...f, isGiftProduct: true }
                  : { ...f, isGiftProduct: false, showHomeGift: false, giftInsideProduct: '' }))}
              />
              Gift Product
            </label>

            {form.isGiftProduct && (
              <div className="mb-4 ml-6 pl-4 border-l-2 border-gold-200" data-testid="gift-fields">
                <label className="flex items-center gap-2 text-[13px] text-ink-700 mb-4">
                  <input
                    id="prod-show-home-gift"
                    type="checkbox"
                    checked={form.showHomeGift}
                    onChange={(e) => setForm((f) => ({ ...f, showHomeGift: e.target.checked }))}
                  />
                  Show Home Gift
                </label>
                <div className={ui.field}>
                  <label className={ui.label} htmlFor="prod-gift-inside">Gift inside product</label>
                  <input
                    id="prod-gift-inside" className={ui.input}
                    value={form.giftInsideProduct}
                    onChange={(e) => setForm((f) => ({ ...f, giftInsideProduct: e.target.value }))}
                    placeholder="e.g. Free perfume sample + gift box"
                  />
                </div>
              </div>
            )}

            <fieldset className="mb-4">
              <legend className={ui.label}>Show on Home Page</legend>
              <div className="flex items-center gap-5 text-[13px] text-ink-700">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="prod-show-on-home"
                    checked={form.showOnHome}
                    onChange={() => setForm((f) => ({ ...f, showOnHome: true }))}
                  />
                  Yes
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="prod-show-on-home"
                    checked={!form.showOnHome}
                    onChange={() => setForm((f) => ({ ...f, showOnHome: false }))}
                  />
                  No
                </label>
              </div>
            </fieldset>

            <div className={ui.field}>
              <label className={ui.label}>Occasion (multi-select)</label>
              <MultiCheckboxField
                options={occasions}
                selectedIds={form.occasionIds}
                onToggle={(id) => toggleMultiSelect('occasionIds', id)}
                emptyText="No occasions yet — add some from Occasion Master."
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label}>Shop by Notes (multi-select)</label>
              <div className="flex flex-col gap-3">
                {NOTE_GROUPS.map((group) => (
                  <div key={group.field} className="flex flex-col gap-[6px]" data-testid={`notes-${group.label.toLowerCase()}`}>
                    <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-gold-700">{group.label}</span>
                    <MultiCheckboxField
                      options={shopByNotes}
                      selectedIds={form[group.field]}
                      onToggle={(id) => toggleMultiSelect(group.field, id)}
                      emptyText="No entries yet — add some from Shop by Notes."
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className={ui.field}>
              <label className={ui.label}>Gender (multi-select)</label>
              <MultiCheckboxField
                options={visibleGenderOptions}
                selectedIds={form.genderIds}
                onToggle={toggleGender}
                emptyText="No genders seeded."
              />
              {selectedExclusive && (
                <span className="text-[11.5px] text-ink-400">
                  {selectedExclusive.name.toLowerCase() === 'layering'
                    ? 'Other genders are hidden while Layering is selected — Layering is chosen on its own.'
                    : 'Men / Women are hidden while Unisex is selected — Unisex already covers both.'}
                </span>
              )}
            </div>

            {/* v13: no Rate / Cut Price on the product — set them per variant in Product Attributes. */}

            <div className={ui.field}>
              <label className={ui.label}>Photos ({existingPhotos.length + newPhotoFiles.length}/{MAX_PHOTOS})</label>
              <div className="flex flex-wrap gap-[10px] mb-2">
                {existingPhotos.map((photo) => (
                  <div key={photo.id} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoUrl(photo.photo) || undefined} alt="" className="w-[56px] h-[56px] rounded-lg object-cover border border-border bg-[#f4f4f2]" />
                    <button
                      type="button" onClick={() => removeExistingPhoto(photo)}
                      className="absolute -top-[6px] -right-[6px] w-[18px] h-[18px] rounded-full border-none bg-danger text-white text-[11px] cursor-pointer leading-[18px]"
                      title="Delete photo"
                    >×</button>
                  </div>
                ))}
                {newPhotoFiles.map((file, i) => (
                  <div key={i} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={URL.createObjectURL(file)} alt="" className="w-[56px] h-[56px] rounded-lg object-cover border border-border bg-[#f4f4f2]" />
                    <button
                      type="button" onClick={() => removeNewPhoto(i)}
                      className="absolute -top-[6px] -right-[6px] w-[18px] h-[18px] rounded-full border-none bg-danger text-white text-[11px] cursor-pointer leading-[18px]"
                      title="Remove"
                    >×</button>
                  </div>
                ))}
              </div>
              {remainingPhotoSlots > 0 ? (
                <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handlePhotoInputChange} />
              ) : (
                <span className="text-xs text-ink-400">Maximum of {MAX_PHOTOS} photos reached.</span>
              )}
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="prod-short-desc">Short Description</label>
              <textarea
                id="prod-short-desc" className={ui.textarea}
                value={form.shortDescription}
                onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label}>Long Description</label>
              <RichTextEditor value={form.longDescription} onChange={(html) => setForm((f) => ({ ...f, longDescription: html }))} />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="prod-meta-title">Meta Title</label>
              <input id="prod-meta-title" className={ui.input} value={form.metaTitle} onChange={(e) => setForm((f) => ({ ...f, metaTitle: e.target.value }))} />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="prod-meta-keyword">Meta Keyword</label>
              <input id="prod-meta-keyword" className={ui.input} value={form.metaKeyword} onChange={(e) => setForm((f) => ({ ...f, metaKeyword: e.target.value }))} />
            </div>

            <div className={ui.field}>
              <label className={ui.label}>Meta Description</label>
              <RichTextEditor value={form.metaDescription} onChange={(html) => setForm((f) => ({ ...f, metaDescription: html }))} />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="prod-head">Head</label>
              <textarea
                id="prod-head" className={cn(ui.textarea, 'font-mono min-h-[70px]')}
                value={form.head}
                onChange={(e) => setForm((f) => ({ ...f, head: e.target.value }))}
              />
            </div>

            <div className={ui.field}>
              <label className={ui.label}>Body</label>
              <RichTextEditor value={form.body} onChange={(html) => setForm((f) => ({ ...f, body: html }))} />
            </div>

            <div className={ui.modalActions}>
              <button type="button" className={ui.secondaryButton} onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className={ui.primaryButton} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Add Product'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {reviewsModalProduct && (
        <ProductReviewsModal product={reviewsModalProduct} onClose={() => setReviewsModalProduct(null)} />
      )}

      {attributesModalProduct && (
        <ProductAttributesModal
          product={attributesModalProduct}
          attributeOptions={attributes}
          onClose={() => setAttributesModalProduct(null)}
        />
      )}
    </div>
  );
}
