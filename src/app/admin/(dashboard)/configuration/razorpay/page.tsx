'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import { alertSuccess, alertError } from '@/lib/alerts';
import type { RazorpaySettings } from '@/lib/types';

export default function RazorpayConfigPage() {
  const { token } = useAuth();
  const [form, setForm] = useState<RazorpaySettings>({ keyId: '', keySecret: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    api
      .getRazorpaySettings(token)
      .then((res) => setForm({ keyId: res.data.razorpay.keyId || '', keySecret: res.data.razorpay.keySecret || '' }))
      .catch((err) => alertError(err instanceof Error ? err.message : 'Failed to load Razorpay settings'))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateRazorpaySettings(token as string, form);
      alertSuccess('Razorpay settings saved');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.h1}>Razorpay Configuration</h1>
        <p className={ui.subtitle}>API credentials used for online payments</p>
      </div>

      <div className={cn(ui.card, 'max-w-[480px]')}>
        <form onSubmit={handleSubmit} className="p-6">
          {loading ? (
            <p className="text-[13.5px] text-ink-400">Loading…</p>
          ) : (
            <>
              <div className={ui.field}>
                <label className={ui.label} htmlFor="rzp-key-id">Key ID</label>
                <input
                  id="rzp-key-id" className={ui.input} required
                  value={form.keyId}
                  onChange={(e) => setForm((f) => ({ ...f, keyId: e.target.value }))}
                  placeholder="rzp_live_xxxxxxxxxxxx"
                />
              </div>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="rzp-key-secret">Key Secret</label>
                <input
                  id="rzp-key-secret" type="password" className={ui.input} required
                  value={form.keySecret}
                  onChange={(e) => setForm((f) => ({ ...f, keySecret: e.target.value }))}
                />
              </div>

              <button type="submit" className={cn(ui.primaryButton, 'w-full')} disabled={saving}>
                {saving ? 'Saving…' : 'Save Configuration'}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
