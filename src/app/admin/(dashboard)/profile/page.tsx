'use client';

import { useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import ChangePasswordForm from '@/components/ChangePasswordForm';

const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'password', label: 'Change Password' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function ProfilePage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<TabId>('profile');

  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.h1}>Profile</h1>
        <p className={ui.subtitle}>Your admin account details</p>
      </div>

      <div className={cn(ui.card, 'max-w-[480px]')}>
        <div className="flex border-b border-border">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex-1 border-none bg-transparent px-4 py-[14px] text-[13.5px] font-semibold cursor-pointer border-b-2',
                tab === t.id ? 'text-ink-900 border-gold-600' : 'text-ink-400 border-transparent'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {tab === 'profile' ? (
            <div className="flex flex-col gap-[14px]">
              <div>
                <div className="text-[11.5px] font-semibold text-ink-400 uppercase tracking-[0.04em]">Name</div>
                <div className="text-[14.5px] text-ink-900">{user?.name}</div>
              </div>
              <div>
                <div className="text-[11.5px] font-semibold text-ink-400 uppercase tracking-[0.04em]">Email</div>
                <div className="text-[14.5px] text-ink-900">{user?.email}</div>
              </div>
              <div>
                <div className="text-[11.5px] font-semibold text-ink-400 uppercase tracking-[0.04em]">Role</div>
                <div className="text-[14.5px] text-ink-900 capitalize">{user?.role}</div>
              </div>
            </div>
          ) : (
            <ChangePasswordForm />
          )}
        </div>
      </div>
    </div>
  );
}
