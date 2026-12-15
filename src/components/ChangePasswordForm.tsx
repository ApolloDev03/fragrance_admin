'use client';

import { useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import { alertSuccess, alertError } from '@/lib/alerts';

export default function ChangePasswordForm() {
  const { token, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      alertError('New password and confirmation do not match');
      return;
    }

    setSaving(true);
    try {
      await api.changePassword(token as string, currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      await alertSuccess('Password updated. Please log in again with your new password.');
      logout();
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Failed to change password');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className={ui.field}>
        <label className={ui.label} htmlFor="current-password">Current Password</label>
        <input
          id="current-password" type="password" required className={ui.input}
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
      </div>

      <div className={ui.field}>
        <label className={ui.label} htmlFor="new-password">New Password</label>
        <input
          id="new-password" type="password" required minLength={4} className={ui.input}
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
      </div>

      <div className={ui.field}>
        <label className={ui.label} htmlFor="confirm-password">Confirm New Password</label>
        <input
          id="confirm-password" type="password" required minLength={4} className={ui.input}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
      </div>

      <button type="submit" className={cn(ui.primaryButton, 'w-full')} disabled={saving}>
        {saving ? 'Updating…' : 'Update Password'}
      </button>
    </form>
  );
}
