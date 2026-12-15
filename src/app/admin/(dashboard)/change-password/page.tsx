'use client';

import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import ChangePasswordForm from '@/components/ChangePasswordForm';

// No longer linked from the sidebar (see Sidebar.tsx) — the Profile page's
// "Change Password" tab is the primary way in now. This route is kept
// working in case it's bookmarked or linked elsewhere.
export default function ChangePasswordPage() {
  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.h1}>Change Password</h1>
        <p className={ui.subtitle}>Update the password for your admin account</p>
      </div>

      <div className={cn(ui.card, 'max-w-[420px]')}>
        <div className="p-6">
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}
