'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import { alertError } from '@/lib/alerts';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function fmtCurrency(n: number | null | undefined) {
  return `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

// Hand-rolled bar chart — no charting library needed for 12 bars. Bar
// heights are percentages of the current year's own max month, so the
// chart always fills the available height regardless of scale.
function SalesBarChart({ monthlyTotals }: { monthlyTotals: number[] }) {
  const max = Math.max(1, ...monthlyTotals);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  return (
    <div className="flex items-end gap-[10px] h-[260px] pt-5 px-2 pb-0">
      {monthlyTotals.map((value, idx) => {
        const heightPct = value > 0 ? Math.max(3, (value / max) * 100) : 0;
        const isHover = hoverIdx === idx;
        return (
          <div
            key={idx}
            className="flex-1 flex flex-col items-center h-full justify-end relative"
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
          >
            {isHover && (
              // Position depends on the same computed bar height as the bar
              // below, so it stays a real inline style rather than a class.
              <div
                className="absolute mb-2 bg-ink-900 text-white text-[11.5px] font-semibold px-2 py-1 rounded-md whitespace-nowrap z-[2]"
                style={{ bottom: `${heightPct}%` }}
              >
                {fmtCurrency(value)}
              </div>
            )}
            <div
              className={cn(
                'w-full max-w-[46px] rounded-t-md transition-colors duration-150',
                isHover ? 'bg-gradient-to-b from-gold-400 to-gold-700' : 'bg-gradient-to-b from-gold-300 to-gold-600'
              )}
              style={{ height: `${heightPct}%`, minHeight: value > 0 ? 3 : 0 }}
            />
            <span className="mt-[10px] text-[12px] font-semibold text-ink-700">{MONTH_LABELS[idx]}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function TotalSalesPage() {
  const { token } = useAuth();
  const [years, setYears] = useState<number[]>([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [monthlyTotals, setMonthlyTotals] = useState<number[]>(Array(12).fill(0));
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);

  const requestSeq = useRef(0);

  async function load(y: number) {
    const seq = ++requestSeq.current;
    setLoading(true);
    try {
      const res = await api.getSalesReport(token as string, y);
      if (seq !== requestSeq.current) return; // a newer year was picked meanwhile — ignore this answer
      setMonthlyTotals(res.data.monthlyTotals);
      setTotal(res.data.total);
      setYears(res.data.availableYears);
      if (!loaded) {
        setYear(res.data.year);
        setLoaded(true);
      }
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to load sales report');
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load(year);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (token && loaded) load(year);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year]);

  const bestMonth = useMemo(() => {
    const max = Math.max(...monthlyTotals);
    if (max <= 0) return null;
    return MONTH_LABELS[monthlyTotals.indexOf(max)];
  }, [monthlyTotals]);

  return (
    <div className={ui.page}>
      <div className={ui.headerRow}>
        <div>
          <h1 className={ui.h1}>Total Sales</h1>
          <p className={ui.subtitle}>Per-month total of paid orders (cancelled orders excluded) for a selected year</p>
        </div>
        <select
          className={cn(ui.select, 'w-auto min-w-[120px]')}
          value={year}
          onChange={(e: ChangeEvent<HTMLSelectElement>) => setYear(Number(e.target.value))}
        >
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
        <div className={cn(ui.card, 'px-5 py-[18px] flex flex-col gap-2')}>
          <span className="text-[12px] font-semibold text-ink-400 uppercase tracking-[0.04em]">Total Sales — {year}</span>
          <span className="text-[26px] font-bold text-ink-900">{loading ? '—' : fmtCurrency(total)}</span>
        </div>
        <div className={cn(ui.card, 'px-5 py-[18px] flex flex-col gap-2')}>
          <span className="text-[12px] font-semibold text-ink-400 uppercase tracking-[0.04em]">Best Month</span>
          <span className="text-[26px] font-bold text-ink-900">{loading ? '—' : (bestMonth || '-')}</span>
        </div>
      </div>

      <div className={ui.card}>
        <div className="px-5 pt-[18px] pb-[6px]">
          <h3 className="m-0 text-[14.5px] font-bold text-ink-900">Monthly Sales — {year}</h3>
        </div>
        {loading ? (
          <div className={ui.emptyRow}>Loading…</div>
        ) : total <= 0 ? (
          <div className={ui.emptyRow}>No paid orders in {year}.</div>
        ) : (
          <SalesBarChart monthlyTotals={monthlyTotals} />
        )}

        <div className={ui.tableWrap}>
          <table className={cn(ui.table, 'min-w-[760px]')}>
            <thead>
              <tr>
                {MONTH_LABELS.map((m) => (
                  <th key={m} className={cn(ui.th, 'text-center')}>{m}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {monthlyTotals.map((v, idx) => (
                  <td key={idx} className={cn(ui.td, 'text-center')}>{fmtCurrency(v)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
