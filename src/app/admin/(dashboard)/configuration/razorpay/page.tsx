'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { api } from '@/lib/api';
import { ui } from '@/lib/adminUi';
import { cn } from '@/lib/cn';
import { alertSuccess, alertError } from '@/lib/alerts';
import SecretInput from '@/components/SecretInput';
import type { RazorpaySettings, ShiprocketSettings } from '@/lib/types';

const SR_EMPTY: ShiprocketSettings = {
  email: '', password: '', pickupLocation: '', webhookToken: '', weight: '0.5', length: '10', breadth: '10', height: '10',
};

function randomSecret(len = 24): string {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint32Array(len);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

// Read-only value with a Copy button (webhook URLs).
function CopyField({ id, value }: { id: string; value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const el = document.getElementById(id) as HTMLInputElement | null;
      el?.select();
      document.execCommand('copy');
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="flex gap-[10px]">
      <input id={id} readOnly className={cn(ui.input, 'flex-1 bg-[#fbf9f2]')} value={value} onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className={ui.secondaryButton} onClick={copy} data-testid={`${id}-copy`}>
        {copied ? 'Copied ✓' : 'Copy'}
      </button>
    </div>
  );
}

export default function RazorpayConfigPage() {
  const { token } = useAuth();
  const [form, setForm] = useState<RazorpaySettings>({ keyId: '', keySecret: '', webhookSecret: '' });
  const [webhookUrl, setWebhookUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [sr, setSr] = useState<ShiprocketSettings>(SR_EMPTY);
  const [srWebhookUrl, setSrWebhookUrl] = useState('');
  const [srSaving, setSrSaving] = useState(false);
  const [srTesting, setSrTesting] = useState(false);
  const [srNote, setSrNote] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!token) return;
    Promise.all([api.getRazorpaySettings(token), api.getShiprocketSettings(token)])
      .then(([rz, shipr]) => {
        const r = rz.data.razorpay;
        setForm({ keyId: r.keyId || '', keySecret: r.keySecret || '', webhookSecret: r.webhookSecret || '' });
        setWebhookUrl(r.webhookUrl || '');
        const s = shipr.data.shiprocket;
        setSr({ ...SR_EMPTY, ...s, weight: String(s.weight ?? '0.5'), length: String(s.length ?? '10'), breadth: String(s.breadth ?? '10'), height: String(s.height ?? '10') });
        setSrWebhookUrl(s.webhookUrl || '');
      })
      .catch((err) => alertError(err instanceof Error ? err.message : 'Failed to load settings'))
      .finally(() => setLoading(false));
  }, [token]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateRazorpaySettings(token as string, { keyId: form.keyId, keySecret: form.keySecret, webhookSecret: form.webhookSecret || '' });
      alertSuccess('Razorpay settings saved');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function saveShiprocket(e: FormEvent) {
    e.preventDefault();
    setSrSaving(true);
    setSrNote(null);
    try {
      const res = await api.updateShiprocketSettings(token as string, sr);
      setSrWebhookUrl(res.data.shiprocket.webhookUrl || srWebhookUrl);
      alertSuccess('Shiprocket settings saved');
    } catch (err) {
      alertError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSrSaving(false);
    }
  }

  async function testShiprocket() {
    setSrTesting(true);
    setSrNote(null);
    try {
      const res = await api.testShiprocket(token as string, { email: sr.email, password: sr.password, pickupLocation: sr.pickupLocation });
      setSrNote({ ok: res.data.pickupFound, text: res.message || 'Connected' });
    } catch (err) {
      setSrNote({ ok: false, text: err instanceof Error ? err.message : 'Connection failed' });
    } finally {
      setSrTesting(false);
    }
  }

  const note = 'text-[12.5px] text-ink-400 mt-0 mb-3 leading-relaxed';

  return (
    <div className={ui.page}>
      <div>
        <h1 className={ui.h1}>Razorpay Configuration</h1>
        <p className={ui.subtitle}>API credentials used for online payments, the Razorpay webhook and Shiprocket shipping</p>
      </div>

      {/* ------------------------------------------------------------------ Razorpay */}
      <div className={cn(ui.card, 'max-w-[560px]')}>
        <form onSubmit={handleSubmit} className="p-6" data-testid="razorpay-form">
          {loading ? (
            <p className="text-[13.5px] text-ink-400">Loading…</p>
          ) : (
            <>
              <h2 className="text-[15px] mb-3">API Keys</h2>
              <div className={ui.field}>
                <label className={ui.label} htmlFor="rzp-key-id">Key ID</label>
                <SecretInput
                  id="rzp-key-id" required
                  value={form.keyId}
                  onChange={(e) => setForm((f) => ({ ...f, keyId: e.target.value }))}
                  placeholder="rzp_live_xxxxxxxxxxxx"
                />
              </div>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="rzp-key-secret">Key Secret</label>
                <SecretInput
                  id="rzp-key-secret" required
                  value={form.keySecret}
                  onChange={(e) => setForm((f) => ({ ...f, keySecret: e.target.value }))}
                />
              </div>

              <hr className="border-0 border-t border-border my-5" />
              <h2 className="text-[15px] mb-1">Webhook <span className="text-[12px] font-normal text-ink-400">(optional — extra security)</span></h2>
              <p className={note}>
                Razorpay calls this URL by itself when a payment succeeds or fails, so an order is updated even if the customer
                closes the browser after paying. <b>Checkout works without it</b> — leave the secret empty if you don&apos;t want to use it.
              </p>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="rzp-webhook-url">Webhook URL <span className="font-normal text-ink-400">(paste in Razorpay Dashboard → Settings → Webhooks)</span></label>
                <CopyField id="rzp-webhook-url" value={webhookUrl} />
              </div>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="rzp-webhook-secret">Webhook Secret</label>
                <div className="flex gap-[10px]">
                  <div className="flex-1">
                    <SecretInput
                      id="rzp-webhook-secret"
                      value={form.webhookSecret || ''}
                      onChange={(e) => setForm((f) => ({ ...f, webhookSecret: e.target.value }))}
                      placeholder="same secret you type in the Razorpay dashboard"
                    />
                  </div>
                  <button type="button" className={ui.secondaryButton} onClick={() => setForm((f) => ({ ...f, webhookSecret: randomSecret() }))} data-testid="rzp-webhook-generate">
                    Generate
                  </button>
                </div>
              </div>

              <p className={note}>
                In the Razorpay dashboard tick these events: <code>payment.captured</code>, <code>order.paid</code>, <code>payment.failed</code>
                {' '}(refund events are only logged). Payments must be set to <b>auto-capture</b>. Save here <i>first</i>, then add the webhook in Razorpay.
              </p>

              <button type="submit" className={cn(ui.primaryButton, 'w-full')} disabled={saving} data-testid="razorpay-save">
                {saving ? 'Saving…' : 'Save Configuration'}
              </button>
            </>
          )}
        </form>
      </div>

      {/* ------------------------------------------------------------------ Shiprocket */}
      <div className={cn(ui.card, 'max-w-[560px]')}>
        <form onSubmit={saveShiprocket} className="p-6" data-testid="shiprocket-form">
          {loading ? (
            <p className="text-[13.5px] text-ink-400">Loading…</p>
          ) : (
            <>
              <h2 className="text-[15px] mb-1">Shiprocket <span className="text-[12px] font-normal text-ink-400">(optional)</span></h2>
              <p className={note}>
                Lets you send a paid order to Shiprocket with one click (Orders → Pending Order → <b>Send to Shiprocket</b>).
                Use the <b>API user</b> created in Shiprocket → Settings → API → Configure → Create an API User (not your normal login).
              </p>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="sr-email">API User Email</label>
                <input id="sr-email" type="email" className={ui.input} autoComplete="off" value={sr.email} onChange={(e) => setSr((s) => ({ ...s, email: e.target.value }))} placeholder="api-user@yourshop.com" />
              </div>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="sr-password">API User Password</label>
                <SecretInput id="sr-password" value={sr.password} onChange={(e) => setSr((s) => ({ ...s, password: e.target.value }))} />
              </div>

              <div className={ui.field}>
                <label className={ui.label} htmlFor="sr-pickup">Pickup Location name</label>
                <input id="sr-pickup" className={ui.input} value={sr.pickupLocation} onChange={(e) => setSr((s) => ({ ...s, pickupLocation: e.target.value }))} placeholder="Primary" />
                <span className="text-[12px] text-ink-400">Exactly as shown in Shiprocket → Settings → Pickup Addresses (the &quot;nickname&quot;).</span>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {([['weight', 'Weight (kg)'], ['length', 'Length (cm)'], ['breadth', 'Breadth (cm)'], ['height', 'Height (cm)']] as const).map(([key, label]) => (
                  <div className={ui.field} key={key}>
                    <label className={ui.label} htmlFor={`sr-${key}`}>{label}</label>
                    <input id={`sr-${key}`} type="number" step="any" min="0.01" className={ui.input} value={sr[key]} onChange={(e) => setSr((s) => ({ ...s, [key]: e.target.value }))} />
                  </div>
                ))}
              </div>
              <p className={note}>Default parcel size/weight used for every order (you can change them per order when sending).</p>

              <hr className="border-0 border-t border-border my-5" />
              <h3 className="text-[14px] mb-1">Tracking webhook</h3>
              <p className={note}>
                Shiprocket → Settings → API → Webhooks: paste this URL and put the same token as <b>Security Token</b>. Shiprocket then
                sends the AWB and every shipment status; the order moves to <b>Dispatched</b> by itself when the AWB arrives.
              </p>
              <div className={ui.field}>
                <label className={ui.label} htmlFor="sr-webhook-url">Webhook URL</label>
                <CopyField id="sr-webhook-url" value={srWebhookUrl} />
              </div>
              <div className={ui.field}>
                <label className={ui.label} htmlFor="sr-webhook-token">Webhook Security Token</label>
                <div className="flex gap-[10px]">
                  <div className="flex-1">
                    <SecretInput id="sr-webhook-token" value={sr.webhookToken} onChange={(e) => setSr((s) => ({ ...s, webhookToken: e.target.value }))} placeholder="any long random text" />
                  </div>
                  <button type="button" className={ui.secondaryButton} onClick={() => setSr((s) => ({ ...s, webhookToken: randomSecret(32) }))} data-testid="sr-token-generate">
                    Generate
                  </button>
                </div>
              </div>

              {srNote && (
                <p role="status" data-testid="sr-test-result" className={cn('text-[13px] rounded-lg px-3 py-2 mb-4', srNote.ok ? 'bg-[#ecfdf5] text-[#0f766e]' : 'bg-danger-bg text-danger')}>
                  {srNote.text}
                </p>
              )}

              <div className="flex gap-[10px]">
                <button type="button" className={cn(ui.secondaryButton, 'flex-1')} onClick={testShiprocket} disabled={srTesting} data-testid="sr-test">
                  {srTesting ? 'Testing…' : 'Test Connection'}
                </button>
                <button type="submit" className={cn(ui.primaryButton, 'flex-1')} disabled={srSaving} data-testid="sr-save">
                  {srSaving ? 'Saving…' : 'Save Shiprocket'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
