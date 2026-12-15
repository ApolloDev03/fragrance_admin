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
import type { Blog } from '@/lib/types';

// CKEditor needs the DOM, so it is only loaded in the browser (same as the FAQ / Testimonial pages)
const RichTextEditor = dynamic(() => import('@/components/RichTextEditor'), {
  ssr: false,
  loading: () => <div className={cn(ui.input, 'text-ink-400')}>Loading editor…</div>,
});

interface BlogForm {
  title: string;
  description: string;
  metaTitle: string;
  metaKeyword: string;
  metaDescription: string;
  head: string;
  body: string;
  sequenceNo: string;
  showHome: boolean;
}

const EMPTY_FORM: BlogForm = {
  title: '', description: '', metaTitle: '', metaKeyword: '', metaDescription: '', head: '', body: '', sequenceNo: '', showHome: false,
};

export default function BlogMasterPage() {
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Blog | null>(null);
  const [form, setForm] = useState<BlogForm>(EMPTY_FORM);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.listBlogs(token as string);
      setBlogs(res.data.blogs);
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load blogs');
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
    if (!q) return blogs;
    return blogs.filter((b) => b.title.toLowerCase().includes(q) || b.slug.toLowerCase().includes(q));
  }, [blogs, search]);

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

  function openEdit(row: Blog) {
    setEditing(row);
    setForm({
      title: row.title,
      description: row.description || '',
      metaTitle: row.meta_title || '',
      metaKeyword: row.meta_keyword || '',
      metaDescription: row.meta_description || '',
      head: row.head || '',
      body: row.body || '',
      sequenceNo: String(row.sequence_no),
      showHome: !!row.show_home,
    });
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

    if (!form.title.trim()) {
      setFormError('Title is required');
      return;
    }

    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('metaTitle', form.metaTitle);
      fd.append('metaKeyword', form.metaKeyword);
      fd.append('metaDescription', form.metaDescription);
      fd.append('head', form.head);
      fd.append('body', form.body);
      fd.append('sequenceNo', form.sequenceNo);
      fd.append('showHome', form.showHome ? 'true' : 'false');
      if (imageFile) fd.append('blog_image', imageFile);

      if (editing) {
        await api.updateBlog(token as string, editing.id, fd);
      } else {
        await api.createBlog(token as string, fd);
      }
      setModalOpen(false);
      await load();
      alertSuccess(editing ? 'Blog updated' : 'Blog created');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: Blog) {
    const ok = await confirmDelete(`blog "${row.title}"`);
    if (!ok) return;
    try {
      await api.deleteBlog(token as string, row.id);
      await load();
      alertSuccess('Blog deleted');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <div className={ui.page}>
      <div className={cn(ui.headerRow, 'max-[560px]:flex-col max-[560px]:items-start')}>
        <div>
          <h1 className={ui.h1}>Blog Master</h1>
          <p className={ui.subtitle}>Articles for the website&apos;s blog — each gets its own unique slug automatically</p>
        </div>
        <button className={ui.primaryButton} onClick={openCreate}>+ Add Blog</button>
      </div>

      <div className={ui.card}>
        <div className={ui.searchRow}>
          <input
            className={ui.searchInput}
            placeholder="Search by title or slug…"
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
                <th className={ui.th}>Slug</th>
                <th className={ui.th}>Show Home</th>
                <th className={cn(ui.th, 'text-right')}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className={ui.emptyRow}>Loading…</td></tr>
              ) : pageItems.length === 0 ? (
                <tr><td colSpan={6} className={ui.emptyRow}>{search ? 'No blogs match your search.' : 'No blogs yet — add your first one above.'}</td></tr>
              ) : (
                pageItems.map((row) => (
                  <tr key={row.id}>
                    <td className={ui.td}>{row.sequence_no}</td>
                    <td className={ui.td}>
                      {row.blog_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photoUrl(row.blog_image) || undefined} alt={row.title} className={ui.thumb} />
                      ) : (
                        <span className={ui.thumbPlaceholder}>N/A</span>
                      )}
                    </td>
                    <td className={ui.td}>{row.title}</td>
                    <td className={cn(ui.td, 'text-ink-400')}>{row.slug}</td>
                    <td className={ui.td}><span className={ui.badge(!!row.show_home)}>{row.show_home ? 'Yes' : 'No'}</span></td>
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
        <Modal title={editing ? 'Edit Blog' : 'Add Blog'} onClose={() => setModalOpen(false)} maxWidth={760}>
          <form onSubmit={handleSubmit}>
            {formError && <p className={ui.error}>{formError}</p>}

            <div className={ui.field}>
              <label className={ui.label} htmlFor="blog-title">Title</label>
              <input
                id="blog-title"
                className={ui.input}
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. How to choose your signature scent"
              />
              {editing && <span className="text-[12px] text-ink-400">Slug: {editing.slug} (updates automatically if you change the title)</span>}
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="blog-image">Image {editing && '(leave empty to keep current)'}</label>
              <input id="blog-image" ref={fileInputRef} type="file" accept="image/*" onChange={handleImageChange} />
              {(imagePreview || editing?.blog_image) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imagePreview || (editing ? photoUrl(editing.blog_image) || undefined : undefined)}
                  alt="Preview"
                  className="w-[120px] h-16 rounded-lg object-cover border border-border bg-[#f4f4f2] mt-2"
                />
              )}
            </div>

            <div className={ui.field}>
              <label className={ui.label}>Description</label>
              <RichTextEditor value={form.description} onChange={(html: string) => setForm((f) => ({ ...f, description: html }))} />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="blog-meta-title">Meta Title</label>
              <input id="blog-meta-title" className={ui.input} value={form.metaTitle} onChange={(e) => setForm((f) => ({ ...f, metaTitle: e.target.value }))} />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="blog-meta-keyword">Meta Keyword</label>
              <input id="blog-meta-keyword" className={ui.input} value={form.metaKeyword} onChange={(e) => setForm((f) => ({ ...f, metaKeyword: e.target.value }))} placeholder="comma, separated, keywords" />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="blog-meta-desc">Meta Description</label>
              <textarea id="blog-meta-desc" className={ui.textarea} value={form.metaDescription} onChange={(e) => setForm((f) => ({ ...f, metaDescription: e.target.value }))} />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="blog-head">Head</label>
              <textarea id="blog-head" className={cn(ui.textarea, 'font-mono text-[12.5px]')} value={form.head} onChange={(e) => setForm((f) => ({ ...f, head: e.target.value }))} placeholder="Code to place in the page <head>" />
            </div>

            <div className={ui.field}>
              <label className={ui.label} htmlFor="blog-body">Body</label>
              <textarea id="blog-body" className={cn(ui.textarea, 'font-mono text-[12.5px]')} value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} placeholder="Code to place in the page <body>" />
            </div>

            <SequenceField id="blog-seq" value={form.sequenceNo} onChange={(v) => setForm((f) => ({ ...f, sequenceNo: v }))} />

            <div className={ui.field}>
              <label className={cn(ui.checkboxItem, 'cursor-pointer')} htmlFor="blog-show-home">
                <input
                  id="blog-show-home"
                  type="checkbox"
                  checked={form.showHome}
                  onChange={(e) => setForm((f) => ({ ...f, showHome: e.target.checked }))}
                />
                <span className="font-semibold text-ink-700 text-[12.5px]">Show on Home page</span>
              </label>
            </div>

            <div className={ui.modalActions}>
              <button type="button" className={ui.secondaryButton} onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className={ui.primaryButton} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save changes' : 'Add Blog'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
