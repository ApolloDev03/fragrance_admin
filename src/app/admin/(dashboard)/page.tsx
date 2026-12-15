'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import type { DashboardStats } from '@/lib/types';

const STAT_CARDS: { key: keyof DashboardStats; label: string }[] = [
  { key: 'totalCategories', label: 'Total Categories' },
  { key: 'totalProducts', label: 'Total Products' },
  { key: 'totalCouriers', label: 'Total Couriers' },
  { key: 'totalSeoPages', label: 'SEO Pages' },
  { key: 'totalBanners', label: 'Total Banners' },
  { key: 'totalOccasions', label: 'Total Occasions' },
  { key: 'totalTestimonials', label: 'Total Testimonials' },
  { key: 'totalShopByNotes', label: 'Shop by Notes' },
  { key: 'totalFaqs', label: 'FAQs' },
];

export default function DashboardPage() {
  const { user, token } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    if (!token) return;
    api
      .getDashboardStats(token)
      .then((res) => setStats(res.data.stats))
      .catch(() => setStats(null))
      .finally(() => setLoadingStats(false));
  }, [token]);

  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.h1}>Welcome, {user?.name}</h1>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
        {STAT_CARDS.map((card) => (
          <div key={card.key} className={`${ui.card} px-5 py-[18px] flex flex-col gap-2`}>
            <span className="text-xs font-semibold text-ink-400 uppercase tracking-[0.04em]">{card.label}</span>
            <span className="text-[26px] font-bold text-ink-900">{loadingStats ? '—' : stats?.[card.key] ?? 0}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
