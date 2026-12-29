'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import { alertSuccess, alertError } from '@/lib/alerts';
import SecretInput from '@/components/SecretInput';
import type { SmtpSettings, TestMailResult } from '@/lib/types';

const EMPTY: SmtpSettings = { host: '', port: '587', secure: false, username: '', password: '', fromEmail: '', fromName: '' };

export default function SmtpConfigPage() {
  const { token } = useAuth();
  const [form, setForm] = useState<SmtpSettings>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string; detail?: TestMailResult } | null>(null);

  useEffect(() => {
    if (!token) return;
    api
      .getSmtpSettings(token)
      .then((res) => setForm({ ...EMPTY, ...res.data.smtp, port: String(res.data.smtp.port || '587') }))
      .catch((err) => alertError(err instanceof Error ? err.message : 'Failed to load SMTP settings'))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateSmtpSettings(token as string, form);
      setForm((f) => ({ ...f, password: res.data.smtp.password }));
      alertSuccess('SMTP settings saved');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleSendTest(e: FormEvent) {
    e.preventDefault();
    if (!testEmail) return;
    setSendingTest(true);
    setTestResult(null);
    try {
      // v20: tests the values currently typed above (even if not saved yet) and shows what the mail server answered
      const res = await api.sendTestMail(token as string, testEmail, form);
      setTestResult({ ok: true, text: res.message || 'Test email sent', detail: res.data });
    } catch (err) {
      setTestResult({ ok: false, text: err instanceof Error ? err.message : 'Failed to send test email' });
    } finally {
      setSendingTest(false);
    }
  }

  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.h1}>SMTP / Email</h1>
        <p className={ui.subtitle}>Outgoing mail server used for transactional emails</p>
      </div>

      <div className={cn(ui.card, 'max-w-[480px]')}>
        <form onSubmit={handleSubmit} className="p-6">
          {loading ? (
            <p className="text-[13.5px] text-ink-400">Loading…</p>
          ) : (
            <>
              <div className={ui.field}>
                <label className={ui.label} htmlFor="smtp-host">Host</label>
                <input id="smtp-host" className={ui.input} required value={form.host} onChange={(e) => setForm((f) => ({ ...f, host: e.target.value }))} placeholder="smtp.gmail.com" />
              </div>

              <div className="flex gap-3">
                <div className={cn(ui.field, 'flex-1')}>
                  <label className={ui.label} htmlFor="smtp-port">Port</label>
                  <input id="smtp-port" className={ui.input} required type="number" value={form.port} onChange={(e) => setForm((f) => ({ ...f, port: e.target.value }))} />
                </div>
                <div className={cn(ui.field, 'flex-1 justify-end')}>
                  <label className={cn(ui.label, 'flex items-center gap-2 mt-[22px]')}>
                    <input type="checkbox" checked={form.secure} onChange={(e) => setForm((f) => ({ ...f, secure: e.target.checked }))} />
                    Use SSL (port 465)
                  </label>
                </div>
              </div>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="smtp-username">Username</label>
                <input id="smtp-username" className={ui.input} required value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} />
              </div>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="smtp-password">Password</label>
                <SecretInput id="smtp-password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
              </div>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="smtp-from-email">From Email</label>
                <input id="smtp-from-email" type="email" className={ui.input} value={form.fromEmail} onChange={(e) => setForm((f) => ({ ...f, fromEmail: e.target.value }))} placeholder="noreply@fragranceandglamour.com" />
              </div>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="smtp-from-name">From Name</label>
                <input id="smtp-from-name" className={ui.input} value={form.fromName} onChange={(e) => setForm((f) => ({ ...f, fromName: e.target.value }))} placeholder="F&G Admin" />
              </div>

              <button type="submit" className={cn(ui.primaryButton, 'w-full')} disabled={saving}>
                {saving ? 'Saving…' : 'Save Configuration'}
              </button>
            </>
          )}
        </form>
      </div>

      <div className={cn(ui.card, 'max-w-[480px]')}>
        <form onSubmit={handleSendTest} className="p-6">
          <h2 className="text-[15px] mb-1">Send Test Email</h2>
          <p className="text-[12.5px] text-ink-400 mt-0 mb-4">
            Sends a real email using the values typed above (no need to save first). The result shows exactly what the mail server answered.
          </p>
          <div className="flex gap-[10px]">
            <input
              type="email" required placeholder="you@example.com"
              className={cn(ui.input, 'flex-1')}
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
            />
            <button type="submit" className={ui.secondaryButton} disabled={sendingTest}>
              {sendingTest ? 'Sending…' : 'Send Test Mail'}
            </button>
          </div>

          {testResult && (
            <div
              role="status" data-testid="smtp-test-result"
              className={cn('mt-4 text-[13px] rounded-lg px-3 py-2 leading-relaxed', testResult.ok ? 'bg-[#ecfdf5] text-[#0f766e]' : 'bg-danger-bg text-danger')}
            >
              <div>{testResult.text}</div>
              {testResult.detail && (
                <ul className="m-0 mt-2 pl-4 text-[12px]">
                  <li>Sent from: {testResult.detail.from}</li>
                  {testResult.detail.replyTo && <li>Reply-To: {testResult.detail.replyTo}</li>}
                  <li>Accepted for: {testResult.detail.accepted.join(', ') || '—'}</li>
                  <li>Mail server said: {testResult.detail.serverResponse}</li>
                </ul>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
