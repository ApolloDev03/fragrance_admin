import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'F&G — Fragrance and Glamour',
  description: 'Fragrance & Glamour — perfumes, attars and glamour essentials',
};

// Root layout for the WHOLE app — the public website at "/" and the admin
// panel at "/admin" both render inside this. It only sets up fonts and the
// global stylesheet; it deliberately has no auth/session logic (that lives
// in src/app/admin/(dashboard)/layout.tsx), so a storefront visitor never
// pays for or depends on anything admin-related.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600&family=Playfair+Display:wght@600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
