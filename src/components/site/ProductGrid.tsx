'use client';

import { useMemo, useState } from 'react';
import { cn } from '@/lib/cn';
import ProductCard from './ProductCard';
import type { StorefrontProductListItem } from '@/lib/types';

// Client component so "Shop by Category" can filter the already-fetched
// product list instantly, with no extra API calls — the public storefront
// API (server/) isn't touched in v9, and it has no public category-listing
// endpoint, so categories here are simply the distinct ones already present
// on the fetched products.
export default function ProductGrid({ products }: { products: StorefrontProductListItem[] }) {
  const categories = useMemo(() => {
    const seen = new Map<number, string>();
    products.forEach((p) => {
      if (!seen.has(p.category_id)) seen.set(p.category_id, p.category_name);
    });
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  }, [products]);

  const [activeCategory, setActiveCategory] = useState<number | null>(null);

  const visible = activeCategory ? products.filter((p) => p.category_id === activeCategory) : products;

  if (products.length === 0) {
    return <p className="text-ink-400 text-sm">No products yet — add some from the admin panel's Product Master.</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      {categories.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveCategory(null)}
            className={cn(
              'text-[13px] font-semibold px-4 py-2 rounded-full border transition-colors',
              activeCategory === null ? 'bg-gold-600 text-white border-gold-600' : 'bg-white text-ink-700 border-border hover:border-gold-400'
            )}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCategory(c.id)}
              className={cn(
                'text-[13px] font-semibold px-4 py-2 rounded-full border transition-colors',
                activeCategory === c.id ? 'bg-gold-600 text-white border-gold-600' : 'bg-white text-ink-700 border-border hover:border-gold-400'
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
        {visible.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
