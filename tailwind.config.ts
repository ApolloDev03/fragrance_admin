import type { Config } from 'tailwindcss';

// Every color Tailwind generates utilities for (bg-gold-500, text-ink-700, ...)
// resolves to a CSS variable defined once in src/app/globals.css. That's the
// "common color palette in one place" — change a value there and every
// Tailwind class using it updates everywhere, without touching component code.
const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      // Matches the admin shell's original off-canvas-drawer breakpoint
      // (880px) — use `nav:` instead of the default `md:` (768px) anywhere
      // the sidebar/topbar need to switch between mobile drawer and
      // permanent desktop layout, so the breakpoint stays exact.
      screens: {
        nav: '880px',
      },
      colors: {
        gold: {
          50: 'var(--gold-50)',
          100: 'var(--gold-100)',
          200: 'var(--gold-200)',
          300: 'var(--gold-300)',
          400: 'var(--gold-400)',
          500: 'var(--gold-500)',
          600: 'var(--gold-600)',
          700: 'var(--gold-700)',
        },
        ink: {
          900: 'var(--ink-900)',
          700: 'var(--ink-700)',
          400: 'var(--ink-400)',
        },
        border: 'var(--border)',
        surface: 'var(--surface)',
        bg: 'var(--bg)',
        danger: 'var(--danger)',
        'danger-bg': 'var(--danger-bg)',
        success: 'var(--success)',
        'success-bg': 'var(--success-bg)',
      },
      fontFamily: {
        sans: ['Outfit', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(26, 20, 5, 0.04)',
        modal: '0 20px 50px rgba(0, 0, 0, 0.2)',
        drawer: '8px 0 24px rgba(0, 0, 0, 0.12)',
      },
    },
  },
  plugins: [],
};

export default config;
