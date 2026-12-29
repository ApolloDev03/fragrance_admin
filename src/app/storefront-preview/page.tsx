import Navbar from '@/components/site/Navbar';
import Footer from '@/components/site/Footer';
import ProductCard from '@/components/site/ProductCard';
import ProductGrid from '@/components/site/ProductGrid';
import { api } from '@/lib/api';
import type { StorefrontProductListItem } from '@/lib/types';

// Always re-fetch the catalog on request rather than baking it in at build
// time — products/categories change from the admin panel independently of
// any rebuild, so this page must never be statically cached.
export const dynamic = 'force-dynamic';

// Public website Home page — server-rendered on every request (no caching
// of the catalog) via the EXISTING public storefront API only
// (POST /api/storefront/products — server/ is untouched in v9). If the API
// is unreachable the page still renders with empty sections instead of
// crashing, since this is the first thing a customer sees.
async function getProducts(): Promise<StorefrontProductListItem[]> {
  try {
    const res = await api.storefrontListProducts({ page: 1, pageSize: 50 });
    return res.data.products;
  } catch {
    return [];
  }
}

// v20: the website home preview now lives here — the root URL (/) opens the admin login instead.
export default async function HomePage() {
  const products = await getProducts();
  const trending = products.filter((p) => p.is_trending).slice(0, 8);
  const newArrivals = products.slice(0, 8);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Hero */}
      <section className="relative bg-gradient-to-br from-gold-50 via-white to-gold-100 overflow-hidden">
        <div className="max-w-6xl mx-auto px-5 py-20 sm:py-28 flex flex-col items-center text-center gap-6">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">Fragrance &amp; Glamour</span>
          <h1 className="font-serif text-4xl sm:text-5xl text-ink-900 max-w-2xl leading-tight">
            Scents &amp; glamour, crafted for every occasion
          </h1>
          <p className="text-ink-700 max-w-xl text-[15px]">
            Discover a curated collection of perfumes, attars and glamour essentials — picked for
            the moments that matter.
          </p>
          <a
            href="#shop"
            className="mt-2 inline-block bg-gradient-to-br from-gold-500 to-gold-700 text-white font-semibold text-sm px-7 py-3 rounded-full shadow-card hover:opacity-90 transition-opacity"
          >
            Shop Now
          </a>
        </div>
      </section>

      {/* Trending */}
      {trending.length > 0 && (
        <section id="trending" className="max-w-6xl mx-auto px-5 py-16 w-full">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.1em] text-gold-700">Handpicked</span>
              <h2 className="font-serif text-2xl text-ink-900 mt-1">Trending Now</h2>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
            {trending.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="bg-gold-50/40 py-16">
          <div className="max-w-6xl mx-auto px-5">
            <div className="flex items-end justify-between mb-8">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-gold-700">Fresh In</span>
                <h2 className="font-serif text-2xl text-ink-900 mt-1">New Arrivals</h2>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {newArrivals.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Shop (all products, client-side category filter) */}
      <section id="shop" className="max-w-6xl mx-auto px-5 py-16 w-full">
        <div className="mb-8">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-gold-700">Browse</span>
          <h2 className="font-serif text-2xl text-ink-900 mt-1">Shop by Category</h2>
        </div>
        <ProductGrid products={products} />
      </section>

      <Footer />
    </div>
  );
}
