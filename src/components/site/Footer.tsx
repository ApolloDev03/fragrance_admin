import Logo from '@/components/Logo';

export default function Footer() {
  return (
    <footer id="contact" className="border-t border-border bg-gold-50/40 mt-16">
      <div className="max-w-6xl mx-auto px-5 py-12 grid gap-10 sm:grid-cols-3">
        <div className="flex flex-col gap-3">
          <Logo width={44} />
          <p className="text-sm text-ink-700 max-w-xs">
            Fragrance &amp; Glamour — curated perfumes, attars and glamour essentials for every occasion.
          </p>
        </div>

        <div className="text-sm text-ink-700 flex flex-col gap-2">
          <span className="font-semibold text-ink-900 mb-1">Get in touch</span>
          <span>hello@fragranceandglamour.com</span>
          <span>+91 00000 00000</span>
        </div>

        <div className="text-sm text-ink-700 flex flex-col gap-2">
          <span className="font-semibold text-ink-900 mb-1">Fragrance &amp; Glamour</span>
          <span>Perfumes &middot; Attars &middot; Gift Sets</span>
          <span>Crafted for every occasion</span>
        </div>
      </div>

      <div className="border-t border-border px-5 py-5 text-center text-xs text-ink-400">
        &copy; {new Date().getFullYear()} Fragrance &amp; Glamour. All rights reserved.
      </div>
    </footer>
  );
}
