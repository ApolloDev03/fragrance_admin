// Shared Tailwind class strings for the admin panel — the v9 replacement
// for v8's lib/adminStyles.js (plain inline style objects). Every admin
// page composes its markup from these instead of hand-rolling CSS classes,
// so the whole panel stays visually consistent from one place, and colors
// still ultimately resolve to the CSS variables in globals.css via the
// gold/ink/border/danger/success tokens in tailwind.config.ts.
//
// Naming mirrors the old `admin.*` keys 1:1 (admin.primaryButton ->
// ui.primaryButton) so every page reads the same way it did in v8.

export const ui = {
  page: 'flex flex-col gap-[22px] max-w-[1100px]',
  headerRow: 'flex items-center justify-between flex-wrap gap-3',
  h1: 'text-[21px] mb-1',
  subtitle: 'mt-0 mb-0 text-[13px] text-ink-400',

  primaryButton:
    'text-[13px] font-semibold text-white bg-gradient-to-br from-gold-500 to-gold-700 border-none rounded-lg px-4 py-[9px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-opacity',
  secondaryButton:
    'text-[13px] font-semibold text-ink-900 bg-white border border-border rounded-lg px-4 py-[9px] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed',
  dangerButton:
    'text-[12.5px] font-semibold text-danger bg-danger-bg border-none rounded-md px-[10px] py-[6px] cursor-pointer',
  iconButton:
    'text-[12.5px] font-semibold text-ink-700 bg-white border border-border rounded-md px-[10px] py-[6px] cursor-pointer',

  card: 'bg-surface border border-border rounded-xl overflow-hidden',
  tableWrap: 'overflow-x-auto',

  searchRow: 'flex items-center gap-[10px] px-4 py-[14px] border-b border-border flex-wrap',
  searchInput:
    'border border-border rounded-lg px-3 py-[9px] text-[13.5px] text-ink-900 bg-white outline-none w-full max-w-[320px] box-border',

  table: 'w-full min-w-[560px] border-collapse',
  th: 'text-left text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-400 px-4 py-3 border-b border-border bg-[#fbf9f2]',
  td: 'px-4 py-3 border-b border-[#f1ece0] text-[13.5px] text-ink-900 align-middle',
  emptyRow: 'px-4 py-8 text-center text-[13.5px] text-ink-400',

  badge: (active: boolean) =>
    active
      ? 'inline-block text-[11px] font-semibold px-[10px] py-[3px] rounded-full bg-[#ecfdf5] text-[#0f766e]'
      : 'inline-block text-[11px] font-semibold px-[10px] py-[3px] rounded-full bg-[#f4f4f2] text-[#71717a]',

  thumb: 'w-10 h-10 rounded-lg object-cover border border-border bg-[#f4f4f2]',
  thumbPlaceholder: 'w-10 h-10 rounded-lg border border-dashed border-border flex items-center justify-center text-[10px] text-ink-400',

  modalOverlay: 'fixed inset-0 bg-[rgba(24,24,27,0.45)] flex items-center justify-center p-5 z-[100]',
  modalCard: 'w-full max-w-[480px] bg-white rounded-[14px] p-7 shadow-modal max-h-[90vh] overflow-y-auto',
  modalTitle: 'text-[17px] mb-[18px]',
  modalActions: 'flex justify-end gap-[10px] mt-[22px]',

  field: 'flex flex-col gap-[6px] mb-4',
  label: 'text-[12.5px] font-semibold text-ink-700',
  input: 'border border-border rounded-lg px-3 py-[10px] text-[13.5px] text-ink-900 bg-white outline-none w-full box-border',
  select: 'border border-border rounded-lg px-3 py-[10px] text-[13.5px] text-ink-900 bg-white outline-none w-full box-border',
  textarea:
    'border border-border rounded-lg px-3 py-[10px] text-[13.5px] text-ink-900 bg-white outline-none w-full box-border font-sans resize-y min-h-[90px]',

  checkboxGrid: 'flex flex-wrap gap-x-4 gap-y-2 border border-border rounded-lg px-3 py-[10px] max-h-[160px] overflow-y-auto bg-white',
  checkboxItem: 'flex items-center gap-[6px] text-[13px] text-ink-900',
  checkboxEmpty: 'text-[12.5px] text-ink-400',

  error: 'mb-4 text-[13px] text-danger bg-danger-bg px-3 py-[9px] rounded-lg',
  success: 'mb-4 text-[13px] text-success bg-success-bg px-3 py-[9px] rounded-lg',
};
