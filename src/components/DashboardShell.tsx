'use client';

import { useState, type ReactNode } from 'react';
import { useAuth } from '@/lib/AuthContext';
import Sidebar from './Sidebar';
import { cn } from '@/lib/cn';

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

export default function DashboardShell({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-ink-400">
        Loading…
      </div>
    );
  }

  if (!user) return null; // AuthProvider is already redirecting to /admin/login

  return (
    <div className="flex min-h-screen">
      <div
        className={cn(
          'fixed inset-0 bg-black/35 z-[55] nav:hidden',
          sidebarOpen ? 'block' : 'hidden'
        )}
        onClick={() => setSidebarOpen(false)}
      />
      <Sidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} />

      <div className="grow flex flex-col min-w-0">
        <header className="h-16 shrink-0 flex items-center justify-between px-4 nav:px-8 border-b border-border bg-gradient-to-r from-gold-50 to-white box-border">
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setSidebarOpen((o) => !o)}
            className="nav:hidden border border-border bg-white rounded-lg w-9 h-9 flex items-center justify-center cursor-pointer text-gold-700"
          >
            <MenuIcon />
          </button>
          <div className="grow" />

          <div className="flex items-center gap-4">
            <div className="text-right leading-[1.3]">
              <div className="text-[13px] font-semibold text-ink-900">{user.name}</div>
              <div className="text-[11.5px] text-gold-700 capitalize font-semibold">{user.role}</div>
            </div>
            <button
              onClick={logout}
              className="border border-gold-500 bg-white rounded-lg px-4 py-2 cursor-pointer font-semibold text-[13px] text-gold-700"
            >
              Log out
            </button>
          </div>
        </header>

        <main className="grow px-4 py-7 nav:px-8 box-border">{children}</main>
      </div>
    </div>
  );
}
