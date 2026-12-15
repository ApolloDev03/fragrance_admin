'use client';

import { AuthProvider } from '@/lib/AuthContext';
import DashboardShell from '@/components/DashboardShell';

// Wraps every protected admin route (everything under /admin except
// /admin/login) with auth + the sidebar/topbar shell. Being a route GROUP
// — "(dashboard)" — it adds no segment to the URL: this file's sibling
// page.tsx is still just "/admin", categories/page.tsx is "/admin/categories".
export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <DashboardShell>{children}</DashboardShell>
    </AuthProvider>
  );
}
