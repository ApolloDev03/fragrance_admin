import Link from 'next/link';
import Logo from '@/components/Logo';

// Public-site navbar — intentionally has no link to /admin anywhere. The
// admin panel isn't a feature customers are meant to discover; whoever
// needs it already knows the URL.
export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-border">
      <div className="max-w-6xl mx-auto px-5 h-[72px] flex items-center justify-between gap-6">
        <Link href="/storefront-preview" className="flex items-center gap-3">
          <Logo width={40} />
          <span className="font-serif text-lg font-semibold text-ink-900 hidden sm:inline">Fragrance &amp; Glamour</span>
        </Link>

        <nav className="flex items-center gap-5 sm:gap-8 text-sm font-medium text-ink-700">
          <Link href="/storefront-preview" className="hover:text-gold-700 transition-colors">Home</Link>
          <a href="#shop" className="hover:text-gold-700 transition-colors">Shop</a>
          <a href="#contact" className="hover:text-gold-700 transition-colors">Contact</a>
        </nav>
      </div>
    </header>
  );
}
