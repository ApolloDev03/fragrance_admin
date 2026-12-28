'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from './Logo';
import { cn } from '@/lib/cn';

// v9: every admin route now lives under /admin (was the site root in v8).
const orderLinks = [
  { href: '/admin/orders', label: 'Order' },
  { href: '/admin/orders/payment-pending', label: 'Payment Pending' },
];

const masterLinks = [
  { href: '/admin/categories', label: 'Category Master' },
  { href: '/admin/subcategories', label: 'Subcategory Master' }, // v18
  { href: '/admin/product', label: 'Product Master' },
  { href: '/admin/couriers', label: 'Courier Master' },
  { href: '/admin/seo-settings', label: 'SEO Setting' },
  { href: '/admin/other-pages', label: 'Other Pages' },
  { href: '/admin/banners', label: 'Banner' },
  { href: '/admin/occasions', label: 'Occasion Master' },
  { href: '/admin/testimonials', label: 'Testimonial Master' },
  { href: '/admin/shop-by-notes', label: 'Shop by Notes' },
  { href: '/admin/faqs', label: 'FAQ Master' },
  { href: '/admin/blogs', label: 'Blog Master' },
];

const reportLinks = [
  { href: '/admin/reports/payment-report', label: 'Payment Report' },
  { href: '/admin/reports/customer-report', label: 'Customer Report' },
  { href: '/admin/reports/total-sales', label: 'Total Sales' },
];

const configLinks = [
  { href: '/admin/configuration/razorpay', label: 'Razorpay Configuration' },
  { href: '/admin/configuration/smtp', label: 'SMTP / Email' },
];

function NavIcon({ shape }: { shape: 'circle' | 'square' }) {
  return (
    <span className="w-[18px] h-[18px] shrink-0 flex items-center justify-center" aria-hidden="true">
      {shape === 'circle' ? (
        <span className="w-2 h-2 rounded-full border-[1.6px] border-current block" />
      ) : (
        <span className="w-3 h-3 rounded-[3px] border-[1.6px] border-current block" />
      )}
    </span>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
      className={cn('transition-transform duration-150', open ? 'rotate-90' : 'rotate-0')}
      aria-hidden="true"
    >
      <polyline points="9 6 15 12 9 18" />
    </svg>
  );
}

// A nested link list (e.g. Order Management's "Order" + "Payment Pending")
// can have one href be a prefix of another, so a plain .startsWith check
// would highlight both at once. Only the longest matching href should light up.
function bestMatchHref(links: { href: string }[], pathname: string): string | null {
  let best: string | null = null;
  for (const l of links) {
    if (pathname.startsWith(l.href) && (!best || l.href.length > best.length)) best = l.href;
  }
  return best;
}

export default function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const pathname = usePathname();
  const orderActive = orderLinks.some((l) => pathname.startsWith(l.href));
  const masterActive = masterLinks.some((l) => pathname.startsWith(l.href));
  const reportActive = reportLinks.some((l) => pathname.startsWith(l.href));
  const configActive = configLinks.some((l) => pathname.startsWith(l.href));
  const orderBestHref = bestMatchHref(orderLinks, pathname);
  const masterBestHref = bestMatchHref(masterLinks, pathname);
  const reportBestHref = bestMatchHref(reportLinks, pathname);
  const configBestHref = bestMatchHref(configLinks, pathname);
  const [orderOpen, setOrderOpen] = useState<boolean>(orderActive || true);
  const [masterOpen, setMasterOpen] = useState(true);
  const [reportOpen, setReportOpen] = useState(reportActive);
  const [configOpen, setConfigOpen] = useState(configActive);

  const linkClass = (active: boolean) =>
    cn(
      'flex items-center gap-3 px-2 py-[9px] rounded-lg text-sm font-medium',
      active ? 'text-gold-700 bg-gold-100' : 'text-ink-700 bg-transparent'
    );

  const groupToggleClass = (active: boolean) =>
    cn(linkClass(active), 'border-none w-full justify-between cursor-pointer font-sans');

  return (
    <div
      className={cn(
        'w-60 shrink-0 h-screen border-r border-border flex flex-col box-border p-[14px] pt-5 overflow-y-auto',
        'bg-gradient-to-b from-gold-50 via-[#fdfcf7] to-white',
        'fixed top-0 left-0 bottom-0 z-[60] -translate-x-full transition-transform duration-200 nav:static nav:translate-x-0',
        open && 'translate-x-0 shadow-drawer'
      )}
    >
      <div className="flex items-center gap-[10px] px-2 pb-[18px] mb-[10px] border-b border-border">
        <Logo width={34} />
        <span className="text-sm font-bold text-gold-700 tracking-[-0.01em]">Admin Panel</span>
      </div>

      <nav className="flex flex-col gap-0.5">
        <Link href="/admin" onClick={onNavigate} className={linkClass(pathname === '/admin')}>
          <NavIcon shape="square" />
          <span>Dashboard</span>
        </Link>

        {/* Order Management */}
        <button type="button" onClick={() => setOrderOpen((o) => !o)} className={groupToggleClass(orderActive && !orderOpen)}>
          <span className="flex items-center gap-3">
            <NavIcon shape="square" />
            <span>Order Management</span>
          </span>
          <Chevron open={orderOpen} />
        </button>
        {orderOpen && (
          <div className="flex flex-col gap-0.5 pl-[22px]">
            {orderLinks.map((l) => (
              <Link key={l.href} href={l.href} onClick={onNavigate} className={cn(linkClass(l.href === orderBestHref), 'text-[13.5px]')}>
                <NavIcon shape="circle" />
                <span>{l.label}</span>
              </Link>
            ))}
          </div>
        )}

        {/* Master */}
        <button type="button" onClick={() => setMasterOpen((o) => !o)} className={groupToggleClass(masterActive && !masterOpen)}>
          <span className="flex items-center gap-3">
            <NavIcon shape="square" />
            <span>Master</span>
          </span>
          <Chevron open={masterOpen} />
        </button>
        {masterOpen && (
          <div className="flex flex-col gap-0.5 pl-[22px]">
            {masterLinks.map((l) => (
              <Link key={l.href} href={l.href} onClick={onNavigate} className={cn(linkClass(l.href === masterBestHref), 'text-[13.5px]')}>
                <NavIcon shape="circle" />
                <span>{l.label}</span>
              </Link>
            ))}
          </div>
        )}

        {/* Contact Inquiry (v16) */}
        <Link href="/admin/contact-inquiries" onClick={onNavigate} className={linkClass(pathname.startsWith('/admin/contact-inquiries'))}>
          <NavIcon shape="square" />
          <span>Contact Inquiry</span>
        </Link>

        {/* Distributor enquiries */}
        <Link href="/admin/distributor-inquiries" onClick={onNavigate} className={linkClass(pathname.startsWith('/admin/distributor-inquiries'))}>
          <NavIcon shape="square" />
          <span>Distributor Inquiry</span>
        </Link>

        {/* Report */}
        <button type="button" onClick={() => setReportOpen((o) => !o)} className={groupToggleClass(reportActive && !reportOpen)}>
          <span className="flex items-center gap-3">
            <NavIcon shape="square" />
            <span>Report</span>
          </span>
          <Chevron open={reportOpen} />
        </button>
        {reportOpen && (
          <div className="flex flex-col gap-0.5 pl-[22px]">
            {reportLinks.map((l) => (
              <Link key={l.href} href={l.href} onClick={onNavigate} className={cn(linkClass(l.href === reportBestHref), 'text-[13.5px]')}>
                <NavIcon shape="circle" />
                <span>{l.label}</span>
              </Link>
            ))}
          </div>
        )}

        {/* Configuration */}
        <button type="button" onClick={() => setConfigOpen((o) => !o)} className={groupToggleClass(configActive && !configOpen)}>
          <span className="flex items-center gap-3">
            <NavIcon shape="square" />
            <span>Configuration</span>
          </span>
          <Chevron open={configOpen} />
        </button>
        {configOpen && (
          <div className="flex flex-col gap-0.5 pl-[22px]">
            {configLinks.map((l) => (
              <Link key={l.href} href={l.href} onClick={onNavigate} className={cn(linkClass(l.href === configBestHref), 'text-[13.5px]')}>
                <NavIcon shape="circle" />
                <span>{l.label}</span>
              </Link>
            ))}
          </div>
        )}

        <div className="h-px bg-border my-3 mx-2" />

        <Link href="/admin/profile" onClick={onNavigate} className={linkClass(pathname === '/admin/profile')}>
          <NavIcon shape="square" />
          <span>Profile</span>
        </Link>
      </nav>
    </div>
  );
}
